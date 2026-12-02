import { randomUUID, randomBytes } from 'node:crypto';
import { DomainError, ErrorCodes } from '../../../src/domain/errors.js';
import { hashPassword, verifyPassword } from './password.js';

const VALID_ROLES = new Set(['ATTENDEE', 'ORGANIZER', 'STAFF']);

export class AuthService {
  constructor(db, { clock = () => new Date(), sessionHours = 8, allowLegacyWithoutAuth = false } = {}) {
    this.db = db;
    this.clock = clock;
    this.sessionHours = sessionHours;
    this.allowLegacyWithoutAuth = allowLegacyWithoutAuth;
  }

  async ensureDemoUsers() {
    const users = [
      ['attendee@eventpulse.ng', 'Demo Attendee', 'Attendee123!', 'ATTENDEE'],
      ['organizer@eventpulse.ng', 'Demo Organizer', 'Organizer123!', 'ORGANIZER'],
      ['staff@eventpulse.ng', 'Demo Staff', 'Staff123!', 'STAFF'],
    ];
    const now = this.clock().toISOString();
    for (const [email, name, password, role] of users) {
      const existing = this.db
        .prepare('SELECT id FROM users WHERE lower(email) = lower(?)')
        .get(email);
      if (existing) continue;
      const { salt, hash } = hashPassword(password);
      this.db
        .prepare(`
          INSERT INTO users (id, name, email, password_hash, password_salt, role, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .run(randomUUID(), name, email, hash, salt, role, now, now);
    }
  }

  async register({ name, email, password, role = 'ATTENDEE' }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedName = String(name || '').trim();
    if (!normalizedName || !normalizedEmail) {
      throw new DomainError(ErrorCodes.VALIDATION_ERROR, 'Name and email are required.');
    }
    if (role !== 'ATTENDEE') {
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        'Public registration is only available for ATTENDEE accounts.'
      );
    }
    let passwordData;
    try {
      passwordData = hashPassword(password);
    } catch (err) {
      throw new DomainError(ErrorCodes.VALIDATION_ERROR, err.message);
    }

    const duplicate = this.db
      .prepare('SELECT id FROM users WHERE lower(email) = lower(?)')
      .get(normalizedEmail);
    if (duplicate) {
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        'An account already exists for this email.'
      );
    }

    const now = this.clock().toISOString();
    const id = randomUUID();
    this.db
      .prepare(`
        INSERT INTO users (id, name, email, password_hash, password_salt, role, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        id,
        normalizedName,
        normalizedEmail,
        passwordData.hash,
        passwordData.salt,
        'ATTENDEE',
        now,
        now
      );
    return this.login(normalizedEmail, password);
  }

  async login(email, password) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const row = this.db
      .prepare(`
        SELECT id, name, email, password_hash, password_salt, role
        FROM users
        WHERE lower(email) = lower(?)
      `)
      .get(normalizedEmail);

    if (!row || !verifyPassword(password, row.password_salt, row.password_hash)) {
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        'Invalid email or password.',
        { email: normalizedEmail }
      );
    }

    const token = randomBytes(32).toString('hex');
    const now = this.clock();
    const expiresAt = new Date(
      now.getTime() + this.sessionHours * 60 * 60 * 1000
    ).toISOString();
    this.db
      .prepare(`
        INSERT INTO auth_sessions (token, user_id, expires_at, created_at)
        VALUES (?, ?, ?, ?)
      `)
      .run(token, row.id, expiresAt, now.toISOString());

    return {
      token,
      expiresAt,
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role,
      },
    };
  }

  async logout(token) {
    if (token) {
      this.db.prepare('DELETE FROM auth_sessions WHERE token = ?').run(token);
    }
  }

  async authenticate(token) {
    if (!token) return null;
    const now = this.clock().toISOString();
    const row = this.db
      .prepare(`
        SELECT s.token, s.expires_at, u.id, u.name, u.email, u.role
        FROM auth_sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token = ? AND s.expires_at > ?
      `)
      .get(token, now);
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      token: row.token,
    };
  }

  requireUser(token, allowedRoles = null) {
    const now = this.clock().toISOString();
    const row = token
      ? this.db
          .prepare(`
            SELECT s.token, s.expires_at, u.id, u.name, u.email, u.role
            FROM auth_sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token = ? AND s.expires_at > ?
          `)
          .get(token, now)
      : null;

    if (!row) {
      if (this.allowLegacyWithoutAuth && !token) return null;
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        'Authentication required.',
        { code: 'UNAUTHORIZED' }
      );
    }
    if (allowedRoles && !allowedRoles.includes(row.role)) {
      throw new DomainError(
        ErrorCodes.VALIDATION_ERROR,
        `This action requires one of these roles: ${allowedRoles.join(', ')}.`,
        { code: 'FORBIDDEN', role: row.role }
      );
    }
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      token: row.token,
    };
  }
}
