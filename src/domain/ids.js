/**
 * Build 1 — Entity IDs and Human-Readable Booking References
 * Uses Node/Browser Web Crypto compatible randomness without external packages.
 */

import { randomBytes } from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomChars(length) {
  const bytes = randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
}

export function createId(prefix = 'id') {
  return `${prefix}_${randomBytes(6).toString('hex')}`;
}

export function createBookingReference() {
  return `TKT-${randomChars(6)}`;
}
