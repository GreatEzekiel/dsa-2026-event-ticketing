/**
 * Build 1 — First-In-First-Out (FIFO) Waitlist Queue
 * Implemented from scratch using a singly linked list so enqueue and dequeue run in O(1) time.
 */

class WaitlistNode {
  constructor(entry) {
    this.entry = entry;
    this.next = null;
  }
}

export class WaitlistQueue {
  constructor() {
    this.head = null;
    this.tail = null;
    this._size = 0;
  }

  get size() {
    return this._size;
  }

  isEmpty() {
    return this._size === 0;
  }

  /**
   * Add an attendee request to the back of the queue in O(1) time.
   */
  enqueue(entry) {
    const node = new WaitlistNode(entry);
    if (!this.tail) {
      this.head = node;
      this.tail = node;
    } else {
      this.tail.next = node;
      this.tail = node;
    }
    this._size += 1;
    return entry;
  }

  /**
   * Remove and return the longest-waiting attendee from the front in O(1) time.
   */
  dequeue() {
    if (!this.head) {
      return null;
    }
    const removed = this.head.entry;
    this.head = this.head.next;
    if (!this.head) {
      this.tail = null;
    }
    this._size -= 1;
    return removed;
  }

  /**
   * Inspect who is next in line without removing them (O(1) time).
   */
  peek() {
    return this.head ? this.head.entry : null;
  }

  /**
   * Check whether an email/attendee is already queued.
   */
  hasAttendee(attendeeEmail) {
    let curr = this.head;
    while (curr) {
      if (curr.entry.attendeeEmail.toLowerCase() === attendeeEmail.toLowerCase()) {
        return true;
      }
      curr = curr.next;
    }
    return false;
  }

  /**
   * Return an ordered array snapshot for display/inspection.
   */
  toArray() {
    const items = [];
    let curr = this.head;
    let position = 1;
    while (curr) {
      items.push({ position, ...curr.entry });
      curr = curr.next;
      position += 1;
    }
    return items;
  }
}
