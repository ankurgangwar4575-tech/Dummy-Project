// All app data access lives here.
// Right now this talks to fake in-memory data.
// Later we can swap each function to call API Gateway + Lambda.
//
// Privacy (same rules as the real backend):
// 1. A user can read only their own DRAW row. We always use CURRENT_USER.userId
//    (stand-in for Cognito JWT "sub"). We never trust a user id from the page.
// 2. A wishlist can be read only by its owner or by the person who drew that owner.
// 3. The organizer has no special view of draws.

import { CURRENT_USER, createSeedData } from './data/fakeData.js';

const STORAGE_KEY = 'santa-fake-store';

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore bad saved data and start from the seed file.
  }
  return createSeedData();
}

const store = loadStore();

function saveStore() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function wait(ms = 250) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function newId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function getActiveMembers(eventId) {
  return (store.members[eventId] || []).filter((m) => m.active);
}

function pairKey(a, b) {
  return [a, b].sort().join('|');
}

function isForbidden(event, giverId, receiverId) {
  if (giverId === receiverId) return true;
  const keys = (event.exclusions || []).map(([a, b]) => pairKey(a, b));
  return keys.includes(pairKey(giverId, receiverId));
}

// Try many random circles until one respects exclusions.
// Circle means: A→B→C→A, so everyone gives one and gets one.
function makeCircleDraw(members, event) {
  const ids = members.map((m) => m.userId);
  if (ids.length < 2) {
    throw new Error('Need at least 2 active members to draw.');
  }

  for (let attempt = 0; attempt < 400; attempt += 1) {
    const shuffled = [...ids];
    // Fisher–Yates shuffle
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const pairs = [];
    let ok = true;
    for (let i = 0; i < shuffled.length; i += 1) {
      const giverId = shuffled[i];
      const receiverId = shuffled[(i + 1) % shuffled.length];
      if (isForbidden(event, giverId, receiverId)) {
        ok = false;
        break;
      }
      pairs.push({ giverId, receiverId });
    }

    if (ok) return pairs;
  }

  throw new Error(
    'Could not make a fair circle with these not-allowed pairs. Try removing an exclusion.',
  );
}

export async function getCurrentUser() {
  await wait();
  return { ...CURRENT_USER };
}

export async function createEvent({ name, budget, date }) {
  await wait();
  if (!name?.trim()) throw new Error('Please enter an event name.');
  if (!budget || Number(budget) <= 0) throw new Error('Please enter a budget in rupees.');
  if (!date) throw new Error('Please pick a gift exchange date.');

  const eventId = newId('evt');
  store.events[eventId] = {
    eventId,
    name: name.trim(),
    budget: Number(budget),
    date,
    organizerId: CURRENT_USER.userId,
    status: 'open',
    exclusions: [],
  };
  store.members[eventId] = [
    {
      userId: CURRENT_USER.userId,
      name: CURRENT_USER.name,
      email: CURRENT_USER.email,
      active: true,
    },
  ];
  store.wishlists[`${eventId}#${CURRENT_USER.userId}`] = { items: [] };
  store.draws[eventId] = {};
  store.lastNotices[eventId] = [];
  saveStore();
  return { ...store.events[eventId] };
}

export async function joinEvent(eventId) {
  await wait();
  const event = store.events[eventId];
  if (!event) throw new Error('No event found for that invite code.');

  const members = store.members[eventId] || [];
  const already = members.find((m) => m.userId === CURRENT_USER.userId);
  if (already) {
    if (!already.active) {
      already.active = true;
      saveStore();
    }
    return { ...event };
  }

  members.push({
    userId: CURRENT_USER.userId,
    name: CURRENT_USER.name,
    email: CURRENT_USER.email,
    active: true,
  });
  store.members[eventId] = members;
  store.wishlists[`${eventId}#${CURRENT_USER.userId}`] = { items: [] };
  saveStore();
  return { ...event };
}

export async function getEvent(eventId) {
  await wait();
  const event = store.events[eventId];
  if (!event) throw new Error('Event not found.');
  return {
    ...event,
    exclusions: event.exclusions.map((pair) => [...pair]),
    lastNotices: [...(store.lastNotices[eventId] || [])],
    inviteCode: eventId,
  };
}

export async function listMembers(eventId) {
  await wait();
  if (!store.events[eventId]) throw new Error('Event not found.');
  return (store.members[eventId] || []).map((m) => ({ ...m }));
}

export async function addExclusion(eventId, userIdA, userIdB) {
  await wait();
  const event = store.events[eventId];
  if (!event) throw new Error('Event not found.');
  if (event.organizerId !== CURRENT_USER.userId) {
    throw new Error('Only the organizer can add not-allowed pairs.');
  }
  if (event.status === 'drawn') {
    throw new Error('The draw already happened. Not-allowed pairs cannot be changed now.');
  }
  if (!userIdA || !userIdB) throw new Error('Pick two members.');
  if (userIdA === userIdB) throw new Error('Pick two different people.');

  const exists = event.exclusions.some(
    ([a, b]) => pairKey(a, b) === pairKey(userIdA, userIdB),
  );
  if (exists) throw new Error('That pair is already not-allowed.');

  event.exclusions.push([userIdA, userIdB]);
  saveStore();
  return event.exclusions.map((pair) => [...pair]);
}

export async function drawEvent(eventId) {
  await wait();
  const event = store.events[eventId];
  if (!event) throw new Error('Event not found.');
  if (event.organizerId !== CURRENT_USER.userId) {
    throw new Error('Only the organizer can press Draw.');
  }
  if (event.status === 'drawn') {
    throw new Error('This event is already drawn.');
  }

  const active = getActiveMembers(eventId);
  const pairs = makeCircleDraw(active, event);
  const draws = {};
  pairs.forEach(({ giverId, receiverId }) => {
    draws[giverId] = { receiverId, version: 1 };
  });
  store.draws[eventId] = draws;
  event.status = 'drawn';
  store.lastNotices[eventId] = [];
  saveStore();
  return { status: event.status };
}

// Uses CURRENT_USER only — never a user id from the browser.
export async function getMyDraw(eventId) {
  await wait();
  const event = store.events[eventId];
  if (!event) throw new Error('Event not found.');
  if (event.status !== 'drawn') {
    return { drawn: false, receiver: null, wishlist: [] };
  }

  const myDraw = store.draws[eventId]?.[CURRENT_USER.userId];
  if (!myDraw) {
    return { drawn: true, receiver: null, wishlist: [] };
  }

  const receiver = (store.members[eventId] || []).find(
    (m) => m.userId === myDraw.receiverId,
  );
  const wish = store.wishlists[`${eventId}#${myDraw.receiverId}`] || { items: [] };

  return {
    drawn: true,
    receiver: receiver ? { userId: receiver.userId, name: receiver.name } : null,
    wishlist: wish.items.map((item) => ({ ...item })),
    version: myDraw.version,
  };
}

export async function getMyWishlist(eventId) {
  await wait();
  if (!store.events[eventId]) throw new Error('Event not found.');
  const wish = store.wishlists[`${eventId}#${CURRENT_USER.userId}`] || { items: [] };
  return wish.items.map((item) => ({ ...item }));
}

export async function addWishlistItem(eventId, text) {
  await wait();
  if (!store.events[eventId]) throw new Error('Event not found.');
  const trimmed = (text || '').trim();
  if (!trimmed) throw new Error('Type a wishlist item first.');

  const key = `${eventId}#${CURRENT_USER.userId}`;
  if (!store.wishlists[key]) store.wishlists[key] = { items: [] };
  const item = { id: newId('w'), text: trimmed };
  store.wishlists[key].items.push(item);
  saveStore();
  return store.wishlists[key].items.map((i) => ({ ...i }));
}

export async function updateWishlistItem(eventId, itemId, text) {
  await wait();
  const trimmed = (text || '').trim();
  if (!trimmed) throw new Error('Item cannot be empty.');
  const key = `${eventId}#${CURRENT_USER.userId}`;
  const items = store.wishlists[key]?.items || [];
  const item = items.find((i) => i.id === itemId);
  if (!item) throw new Error('Item not found.');
  item.text = trimmed;
  saveStore();
  return items.map((i) => ({ ...i }));
}

export async function deleteWishlistItem(eventId, itemId) {
  await wait();
  const key = `${eventId}#${CURRENT_USER.userId}`;
  const wish = store.wishlists[key];
  if (!wish) return [];
  wish.items = wish.items.filter((i) => i.id !== itemId);
  saveStore();
  return wish.items.map((i) => ({ ...i }));
}

// Organizer marks someone inactive, then reconnects the circle with as few
// changes as possible. Only people whose receiver changed are "told".
export async function dropoutMember(eventId, memberId) {
  await wait();
  const event = store.events[eventId];
  if (!event) throw new Error('Event not found.');
  if (event.organizerId !== CURRENT_USER.userId) {
    throw new Error('Only the organizer can mark a dropout.');
  }
  if (!memberId) throw new Error('Pick the person who dropped out.');
  if (memberId === event.organizerId) {
    throw new Error('The organizer cannot drop out of their own event in this demo.');
  }

  const members = store.members[eventId] || [];
  const member = members.find((m) => m.userId === memberId);
  if (!member || !member.active) throw new Error('That member is not active.');

  member.active = false;
  const nameById = Object.fromEntries(members.map((m) => [m.userId, m.name]));

  if (event.status !== 'drawn') {
    store.lastNotices[eventId] = [];
    saveStore();
    return {
      affectedNames: [],
      message: `${member.name} was removed. The draw has not happened yet, so nobody else needed an update.`,
    };
  }

  const draws = store.draws[eventId];
  const giverToDropout = Object.keys(draws).find(
    (giverId) => draws[giverId].receiverId === memberId,
  );
  const dropoutDraw = draws[memberId];
  const nextReceiver = dropoutDraw?.receiverId;

  delete draws[memberId];

  const affected = [];

  // Simple fix: the person who gave to the dropout now gives to who the dropout was giving to.
  if (giverToDropout && nextReceiver && giverToDropout !== nextReceiver) {
    if (isForbidden(event, giverToDropout, nextReceiver)) {
      // Rare case: skip-ahead is not allowed, so rebuild a new circle and
      // keep as many old pairs as we can.
      const active = getActiveMembers(eventId);
      const oldPairs = { ...draws };
      const newPairs = makeCircleDraw(active, event);
      const nextDraws = {};
      newPairs.forEach(({ giverId, receiverId }) => {
        const prev = oldPairs[giverId];
        const version = prev && prev.receiverId === receiverId ? prev.version : (prev?.version || 1) + 1;
        nextDraws[giverId] = { receiverId, version };
        if (!prev || prev.receiverId !== receiverId) {
          affected.push(nameById[giverId] || giverId);
        }
      });
      store.draws[eventId] = nextDraws;
    } else {
      const prev = draws[giverToDropout];
      draws[giverToDropout] = {
        receiverId: nextReceiver,
        version: (prev?.version || 1) + 1,
      };
      affected.push(nameById[giverToDropout] || giverToDropout);
    }
  }

  store.lastNotices[eventId] = affected;
  saveStore();

  const told =
    affected.length === 0
      ? 'Nobody else needed a new assignment.'
      : `Only told: ${affected.join(', ')}.`;

  return {
    affectedNames: affected,
    message: `${member.name} left the circle. ${told}`,
  };
}
