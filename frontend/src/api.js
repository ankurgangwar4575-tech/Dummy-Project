// Single entry point for all app data access.
//
// Two backends with identical function names:
//   - api.real.js  -> live API Gateway + Lambda + Cognito (default)
//   - api.fake.js  -> in-memory demo data (only when VITE_USE_FAKE=true)
//
// Pages import from THIS file and never care which one is active.

import * as fake from './api.fake.js';
import * as real from './api.real.js';
import { USE_FAKE } from './auth.js';

const impl = USE_FAKE ? fake : real;

export const getCurrentUser = (...args) => impl.getCurrentUser(...args);
export const createEvent = (...args) => impl.createEvent(...args);
export const joinEvent = (...args) => impl.joinEvent(...args);
export const getEvent = (...args) => impl.getEvent(...args);
export const listMembers = (...args) => impl.listMembers(...args);
export const addExclusion = (...args) => impl.addExclusion(...args);
export const drawEvent = (...args) => impl.drawEvent(...args);
export const getMyDraw = (...args) => impl.getMyDraw(...args);
export const getMyWishlist = (...args) => impl.getMyWishlist(...args);
export const addWishlistItem = (...args) => impl.addWishlistItem(...args);
export const updateWishlistItem = (...args) => impl.updateWishlistItem(...args);
export const deleteWishlistItem = (...args) => impl.deleteWishlistItem(...args);
export const dropoutMember = (...args) => impl.dropoutMember(...args);
