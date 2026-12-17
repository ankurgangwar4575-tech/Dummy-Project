// Seed data that looks like our future DynamoDB rows.
// PK / SK are here so the shape matches the real table later.

export const CURRENT_USER = {
  userId: 'user-ansh',
  name: 'Ansh',
  email: 'ansh@example.com',
};

const seedEventId = 'evt-friends-2026';

export function createSeedData() {
  return {
    events: {
      [seedEventId]: {
        eventId: seedEventId,
        name: 'Friends Across Cities 2026',
        budget: 1500,
        date: '2026-12-24',
        organizerId: CURRENT_USER.userId,
        status: 'open', // "open" or "drawn"
        exclusions: [
          ['user-priya', 'user-rohan'], // couple — must not be matched
        ],
      },
    },
    members: {
      [seedEventId]: [
        { userId: 'user-ansh', name: 'Ansh', email: 'ansh@example.com', active: true },
        { userId: 'user-priya', name: 'Priya', email: 'priya@example.com', active: true },
        { userId: 'user-rohan', name: 'Rohan', email: 'rohan@example.com', active: true },
        { userId: 'user-meera', name: 'Meera', email: 'meera@example.com', active: true },
        { userId: 'user-vikram', name: 'Vikram', email: 'vikram@example.com', active: true },
        { userId: 'user-kavya', name: 'Kavya', email: 'kavya@example.com', active: true },
      ],
    },
    wishlists: {
      [`${seedEventId}#user-ansh`]: {
        items: [
          { id: 'w1', text: 'Warm wool socks' },
          { id: 'w2', text: 'A tiny succulent' },
        ],
      },
      [`${seedEventId}#user-priya`]: {
        items: [
          { id: 'w3', text: 'Spiced chai sampler' },
          { id: 'w4', text: 'Hardcover mystery novel' },
        ],
      },
      [`${seedEventId}#user-rohan`]: {
        items: [{ id: 'w5', text: 'Wireless earbuds case' }],
      },
      [`${seedEventId}#user-meera`]: {
        items: [
          { id: 'w6', text: 'Watercolour postcard set' },
          { id: 'w7', text: 'Scented soy candle' },
        ],
      },
      [`${seedEventId}#user-vikram`]: {
        items: [{ id: 'w8', text: 'Board game for two' }],
      },
      [`${seedEventId}#user-kavya`]: {
        items: [
          { id: 'w9', text: 'Red knit beanie' },
          { id: 'w10', text: 'Hot chocolate mix' },
        ],
      },
    },
    // DRAW rows: giverId -> { receiverId, version }
    draws: {
      [seedEventId]: {},
    },
    // Names of people whose assignment changed after a dropout (demo only)
    lastNotices: {
      [seedEventId]: [],
    },
  };
}
