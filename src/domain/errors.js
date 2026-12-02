export const ErrorCodes = Object.freeze({
  SOLD_OUT: 'SOLD_OUT',
  INVALID_QTY: 'INVALID_QTY',
  INVALID_AMOUNT: 'INVALID_AMOUNT',
  NOT_FOUND: 'NOT_FOUND',
  DUPLICATE_WAITLIST: 'DUPLICATE_WAITLIST',
  ALREADY_CANCELLED: 'ALREADY_CANCELLED',
});

export class DomainError extends Error {
  constructor(code, message, meta = {}) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
    this.meta = meta;
  }
}
