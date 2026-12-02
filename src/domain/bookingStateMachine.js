import { DomainError, ErrorCodes } from './errors.js';

export const BookingStates = Object.freeze({
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED',
  REFUNDED: 'REFUNDED',
  CHECKED_IN: 'CHECKED_IN',
});

export const ALLOWED_TRANSITIONS = Object.freeze({
  [BookingStates.PENDING]: new Set([
    BookingStates.CONFIRMED,
    BookingStates.EXPIRED,
    BookingStates.CANCELLED,
  ]),
  [BookingStates.CONFIRMED]: new Set([
    BookingStates.CHECKED_IN,
    BookingStates.CANCELLED,
  ]),
  [BookingStates.CANCELLED]: new Set([
    BookingStates.REFUNDED,
  ]),
  [BookingStates.EXPIRED]: new Set([]),
  [BookingStates.REFUNDED]: new Set([]),
  [BookingStates.CHECKED_IN]: new Set([]),
});

export function canTransition(fromState, toState) {
  const allowed = ALLOWED_TRANSITIONS[fromState];
  return Boolean(allowed && allowed.has(toState));
}

export function getAllowedNextStates(fromState) {
  const allowed = ALLOWED_TRANSITIONS[fromState];
  return allowed ? Array.from(allowed) : [];
}

export function transitionBookingState(booking, nextState, atIso = new Date().toISOString()) {
  const currentState = booking.status;

  if (!canTransition(currentState, nextState)) {
    throw new DomainError(
      ErrorCodes.INVALID_TRANSITION,
      `Cannot transition booking ${booking.reference || booking.id || ''} from ${currentState} to ${nextState}.`.trim(),
      {
        from: currentState,
        to: nextState,
        allowedNextStates: getAllowedNextStates(currentState),
      }
    );
  }

  booking.status = nextState;
  booking.updatedAt = atIso;

  if (nextState === BookingStates.CONFIRMED) booking.confirmedAt = atIso;
  if (nextState === BookingStates.EXPIRED) booking.expiredAt = atIso;
  if (nextState === BookingStates.CANCELLED) booking.cancelledAt = atIso;
  if (nextState === BookingStates.REFUNDED) booking.refundedAt = atIso;
  if (nextState === BookingStates.CHECKED_IN) booking.checkedInAt = atIso;

  return booking;
}
