const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomChars(length) {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
}

export function createBrowserId(prefix = 'id') {
  return `${prefix}_${randomChars(8).toLowerCase()}`;
}

export function createBrowserBookingReference() {
  return `TKT-${randomChars(6)}`;
}
