// Real API client: talks to API Gateway + Lambda + Cognito.
//
// Every function has the SAME name and (mostly) the SAME return shape as the
// old fake api.js, so the pages barely change. Differences are translated
// here so pages never see raw server shapes:
//   - event.eventDate  -> event.date
//   - status "OPEN"/"DRAWN" -> "open"/"drawn"
//   - exclusions {giverId,receiverId} (one direction per row) -> [[a,b],...]
//   - wishlist items {title,notes,url} -> {id,text,...}
//   - my-draw 409 -> { drawn:false }
//
// Privacy: the user id is NEVER sent by the browser. The backend reads it
// from the Cognito JWT "sub" claim. We only send the ID token itself.

import { API_URL, getIdToken, getSessionUser } from './auth.js';

export class ApiError extends Error {
  constructor(message, status = 0, code = '') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

// One helper for every call: adds the ID token, parses JSON, unwraps
// { success, data } / { success:false, error }.
async function apiFetch(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${await getIdToken()}`,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your internet and try again.');
  }

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    // Non-JSON response (e.g. a proxy error page).
  }

  if (!res.ok || payload?.success === false) {
    const message =
      payload?.error?.message || `Something went wrong (HTTP ${res.status}).`;
    throw new ApiError(message, res.status, payload?.error?.code || '');
  }

  return payload?.data;
}

// ---------- shape helpers ----------

// Server exclusions are DIRECTED rows {giverId, receiverId}.
// The UI thinks in unordered "these two must not match" pairs, so we store
// BOTH directions on the server and show each pair only once.
function pairKey(a, b) {
  return [a, b].sort().join('|');
}

function exclusionsToPairs(exclusions) {
  const seen = new Set();
  const pairs = [];
  for (const e of exclusions || []) {
    const key = pairKey(e.giverId, e.receiverId);
    if (!seen.has(key)) {
      seen.add(key);
      pairs.push([e.giverId, e.receiverId]);
    }
  }
  return pairs;
}

function normalizeEvent(ev) {
  return {
    eventId: ev.eventId,
    name: ev.name,
    budget: ev.budget,
    date: ev.eventDate,
    organizerId: ev.organizerId,
    status: String(ev.status || '').toLowerCase(), // "OPEN" -> "open"
    exclusions: exclusionsToPairs(ev.exclusions),
    inviteCode: ev.inviteCode,
    drawVersion: ev.drawVersion || 0,
    lastNotices: [], // the real API never reveals who was affected
  };
}

// Server wishlist items are {id,title,notes,url}; the UI uses {id,text}.
function serverItemToUi(item) {
  return { id: item.id, text: item.title, notes: item.notes || '', url: item.url || '' };
}

function uiItemToServer(item) {
  return {
    id: item.id,
    title: item.text ?? item.title,
    notes: item.notes || '',
    url: item.url || '',
  };
}

// ---------- exported api (same names as the fake version) ----------

export async function getCurrentUser() {
  return getSessionUser();
}

export async function createEvent({ name, budget, date, organizerName }) {
  if (!name?.trim()) throw new ApiError('Please enter an event name.');
  if (!budget || Number(budget) <= 0) throw new ApiError('Please enter a budget in rupees.');
  if (!date) throw new ApiError('Please pick a gift exchange date.');

  // The pool has no "name" attribute, so ask the page for one; fall back
  // to the signed-in user's display name (their email).
  let displayName = organizerName?.trim();
  if (!displayName) {
    displayName = (await getSessionUser()).name || 'Friend';
  }

  const data = await apiFetch('/events', {
    method: 'POST',
    body: {
      name: name.trim(),
      budget: Number(budget),
      eventDate: date,
      organizerName: displayName,
    },
  });
  return normalizeEvent(data);
}

// opts = { inviteCode, name } — both required by the real API.
export async function joinEvent(eventId, opts = {}) {
  const inviteCode = (opts.inviteCode || '').trim();
  const name = (opts.name || '').trim();
  if (!inviteCode) throw new ApiError('Please enter the invite code.');
  if (!name) throw new ApiError('Please enter your name.');

  const data = await apiFetch(`/events/${encodeURIComponent(eventId)}/join`, {
    method: 'POST',
    body: { inviteCode, name },
  });
  // The server returns the new member row; the page only needs the event id.
  return { eventId: data?.eventId || eventId };
}

export async function getEvent(eventId) {
  const data = await apiFetch(`/events/${encodeURIComponent(eventId)}`);
  return normalizeEvent(data);
}

export async function listMembers(eventId) {
  const data = await apiFetch(`/events/${encodeURIComponent(eventId)}/members`);
  return (data?.members || []).map((m) => ({
    userId: m.userId,
    name: m.name,
    active: m.active !== false,
    joinedAt: m.joinedAt,
  }));
}

// The PUT endpoint replaces the WHOLE exclusion list, so we read the current
// list, add our pair (in both directions), and write it back.
export async function addExclusion(eventId, userIdA, userIdB) {
  if (!userIdA || !userIdB) throw new ApiError('Pick two members.');
  if (userIdA === userIdB) throw new ApiError('Pick two different people.');

  const event = await getEvent(eventId);
  const key = pairKey(userIdA, userIdB);
  const alreadyThere = event.exclusions.some(
    ([a, b]) => pairKey(a, b) === key,
  );
  if (alreadyThere) throw new ApiError('That pair is already not-allowed.');

  // Store both directions so the pair can never be matched either way.
  const exclusions = [
    ...(await getRawExclusions(eventId)),
    { giverId: userIdA, receiverId: userIdB },
    { giverId: userIdB, receiverId: userIdA },
  ];

  await apiFetch(`/events/${encodeURIComponent(eventId)}/exclusions`, {
    method: 'PUT',
    body: { exclusions },
  });
  return exclusionsToPairs(exclusions);
}

async function getRawExclusions(eventId) {
  const data = await apiFetch(`/events/${encodeURIComponent(eventId)}`);
  return data?.exclusions || [];
}

export async function drawEvent(eventId) {
  // Server returns { status: "DRAWN", drawVersion } — and NEVER the mapping.
  await apiFetch(`/events/${encodeURIComponent(eventId)}/draw`, {
    method: 'POST',
  });
  return { status: 'drawn' };
}

// Reveal: the server only ever returns MY assignment.
// 409 = draw not generated yet -> { drawn:false }.
// 404 = I have no draw row (e.g. I dropped out) -> drawn but no match.
export async function getMyDraw(eventId) {
  let draw;
  try {
    draw = await apiFetch(`/events/${encodeURIComponent(eventId)}/my-draw`);
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      return { drawn: false, receiver: null, wishlist: [] };
    }
    if (err instanceof ApiError && err.status === 404) {
      return { drawn: true, receiver: null, wishlist: [], version: 0 };
    }
    throw err;
  }

  // The draw row only has the recipient; the wishlist comes from a second
  // call that the server only allows for the person who drew them.
  let wishlist = [];
  try {
    const assigned = await apiFetch(
      `/events/${encodeURIComponent(eventId)}/assigned-wishlist`,
    );
    wishlist = (assigned?.items || []).map(serverItemToUi);
  } catch {
    // No wishlist yet (or not allowed) — show an empty list, not an error.
    wishlist = [];
  }

  return {
    drawn: true,
    receiver: draw?.recipient
      ? { userId: draw.recipient.userId, name: draw.recipient.name }
      : null,
    wishlist,
    version: draw?.version || 1,
  };
}

export async function getMyWishlist(eventId) {
  const data = await apiFetch(`/events/${encodeURIComponent(eventId)}/my-wishlist`);
  return (data?.items || []).map(serverItemToUi);
}

// The wishlist PUT replaces the whole list, so read-modify-write each time.
async function readServerWishlist(eventId) {
  const data = await apiFetch(`/events/${encodeURIComponent(eventId)}/my-wishlist`);
  return data?.items || [];
}

async function putWishlist(eventId, items) {
  const data = await apiFetch(`/events/${encodeURIComponent(eventId)}/wishlist`, {
    method: 'PUT',
    body: { items: items.map(uiItemToServer) },
  });
  return (data?.items || []).map(serverItemToUi);
}

export async function addWishlistItem(eventId, text) {
  const trimmed = (text || '').trim();
  if (!trimmed) throw new ApiError('Type a wishlist item first.');
  const items = await readServerWishlist(eventId);
  items.push({ title: trimmed, notes: '', url: '' });
  return putWishlist(eventId, items);
}

export async function updateWishlistItem(eventId, itemId, text) {
  const trimmed = (text || '').trim();
  if (!trimmed) throw new ApiError('Item cannot be empty.');
  const items = await readServerWishlist(eventId);
  const item = items.find((i) => i.id === itemId);
  if (!item) throw new ApiError('Item not found.');
  item.title = trimmed;
  return putWishlist(eventId, items);
}

export async function deleteWishlistItem(eventId, itemId) {
  const items = await readServerWishlist(eventId);
  return putWishlist(eventId, items.filter((i) => i.id !== itemId));
}

// Organizer marks someone inactive; the server fixes the circle and only
// returns a COUNT of affected people — never names (privacy rule 4).
export async function dropoutMember(eventId, memberId) {
  if (!memberId) throw new ApiError('Pick the person who dropped out.');

  const data = await apiFetch(`/events/${encodeURIComponent(eventId)}/dropout`, {
    method: 'POST',
    body: { targetUserId: memberId },
  });

  const affected = data?.affectedCount ?? 0;
  const message = data?.redrawRequired
    ? 'Too many assignments would change, so the draw was reset. The organizer needs to press Draw again.'
    : affected === 0
      ? 'They left the circle. Nobody else needed a new match.'
      : `They left the circle. ${affected} assignment${affected === 1 ? '' : 's'} changed — only the affected members were notified.`;

  return { affectedNames: [], message };
}
