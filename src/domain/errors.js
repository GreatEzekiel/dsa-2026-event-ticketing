export const ErrorCodes = Object.freeze({
  SOLD_OUT: 'SOLD_OUT',
  INVALID_QTY: 'INVALID_QTY',
  INVALID_AMOUNT: 'INVALID_AMOUNT',
  NOT_FOUND: 'NOT_FOUND',
  DUPLICATE_WAITLIST: 'DUPLICATE_WAITLIST',
  ALREADY_CANCELLED: 'ALREADY_CANCELLED',
  INVALID_TRANSITION: 'INVALID_TRANSITION',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  NO_SEATS_AVAILABLE: 'NO_SEATS_AVAILABLE',
});

export class DomainError extends Error {
  constructor(code, message, meta = {}) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
    this.meta = meta;
  }
}
