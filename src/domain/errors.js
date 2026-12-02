/**
 * Build 1 — Domain Error Types
 * Pure JavaScript: no I/O, no HTTP, no framework dependencies.
 */

export const ErrorCodes = Object.freeze({
  SOLD_OUT: 'SOLD_OUT',
  INVALID_QTY: 'INVALID_QTY',
  INVALID_AMOUNT: 'INVALID_AMOUNT',
  NOT_FOUND: 'NOT_FOUND',
  DUPLICATE_WAITLIST: 'DUPLICATE_WAITLIST',
  ALREADY_CANCELLED: 'ALREADY_CANCELLED',
});

export class DomainError extends Error {
  /**
   * @param {string} code - Machine-readable error code (e.g. 'SOLD_OUT')
   * @param {string} message - Human-readable explanation
   * @param {Record<string, unknown>} [meta] - Optional structured context
   */
  constructor(code, message, meta = {}) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
    this.meta = meta;
  }
}
