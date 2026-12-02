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

  peek() {
    return this.head ? this.head.entry : null;
  }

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
