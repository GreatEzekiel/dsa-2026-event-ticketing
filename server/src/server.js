/**
 * Build 3 + Build 4 + Build 5 + Build 6 + Build 7 — SQLite-Backed Node.js HTTP Server & REST API
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createId, createBookingReference } from '../../src/domain/ids.js';
import { openSqliteDatabase } from './db/sqlite.js';
import {
  SqliteEventRepository,
  SqliteBookingRepository,
  SqliteWaitlistRepository,
} from './repos/sqliteRepositories.js';
import { TicketingService } from './services/ticketingService.js';
import { handleApiRequest } from './routes/api.js';
import { AuthService } from './auth/AuthService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DIST_DIR = path.resolve(__dirname, '../../dist');

const MIME_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
});

export function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function serveStaticFile(res, distDir, urlPath) {
  const cleanPath = urlPath === '/' ? '/index.html' : urlPath;
  const resolved = path.resolve(distDir, `.${cleanPath}`);

  if (!resolved.startsWith(distDir + path.sep) && resolved !== distDir) {
    sendJson(res, 403, { error: 'Forbidden path' });
    return true;
  }

  if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const content = fs.readFileSync(resolved);
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
    return true;
  }

  return false;
}

export async function createSqliteService(dbPath = process.env.SQLITE_DB_PATH || 'data/eventpulse.sqlite') {
  const db = openSqliteDatabase(dbPath);
  const eventRepo = new SqliteEventRepository(db);
  const bookingRepo = new SqliteBookingRepository(db);
  const waitlistRepo = new SqliteWaitlistRepository(db);
  const authService = new AuthService(db, {
    allowLegacyWithoutAuth: dbPath === ':memory:',
  });
  await authService.ensureDemoUsers();
  const service = new TicketingService({
    eventRepo,
    bookingRepo,
    waitlistRepo,
    idGenerator: createId,
    refGenerator: createBookingReference,
  });

  const existing = await service.searchEvents({ includeUnpublished: true });
  if (existing.length === 0) {
    await service.createEvent({
      title: 'Awka Innovation & SME Bootcamp',
      city: 'Awka',
      venue: 'Prof. Kenneth Dike E-Library Auditorium, Awka',
      startsAt: '2026-12-06T11:00:00Z',
      published: true,
      tiers: [
        { name: 'Bootcamp', priceCents: 180000, capacity: 40 },
        { name: 'Mentor Plus', priceCents: 650000, capacity: 12 },
      ],
    });

    await service.createEvent({
      title: 'Abuja Fintech & Digital Policy Forum',
      city: 'Abuja',
      venue: 'Transcorp Hilton Congress Hall, Abuja',
      startsAt: '2026-12-12T09:00:00Z',
      published: true,
      tiers: [
        { name: 'Standard Delegate', priceCents: 750000, capacity: 30 },
        { name: 'Executive Pass', priceCents: 2000000, capacity: 10 },
      ],
    });

    await service.createEvent({
      title: 'Lagos Waterfront Jazz & Tech Mixer',
      city: 'Lagos',
      venue: 'Victoria Island Harbour Deck, Lagos',
      startsAt: '2026-12-18T18:00:00Z',
      published: true,
      tiers: [
        { name: 'Regular Entry', priceCents: 500000, capacity: 50 },
        { name: 'VIP Waterfront', priceCents: 1500000, capacity: 2 },
      ],
    });
  }

  return { service, db, authService };
}

export function createAppServer({
  service,
  dbPath = ':memory:',
  distDir = DEFAULT_DIST_DIR,
  startedAt = Date.now(),
} = {}) {
  let dbInstance = null;
  let authServiceInstance = null;
  const servicePromise = service
    ? Promise.resolve(service)
    : createSqliteService(dbPath).then((res) => {
        dbInstance = res.db;
        authServiceInstance = res.authService;
        return res.service;
      });

  const server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,PATCH,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      });
      res.end();
      return;
    }

    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    const pathname = reqUrl.pathname;

    if (req.method === 'GET' && pathname === '/health') {
      sendJson(res, 200, {
        status: 'ok',
        service: 'eventpulse-sqlite-api',
        build: 'build-9',
        storage: 'sqlite',
        uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
      });
      return;
    }

    if (pathname.startsWith('/api/')) {
      const resolvedService = await servicePromise;
      const handled = await handleApiRequest({
        req,
        res,
        pathname,
        searchParams: reqUrl.searchParams,
        service: resolvedService,
        authService: authServiceInstance,
        sendJson,
      });
      if (handled) return;
    }

    if (req.method === 'GET' && serveStaticFile(res, distDir, pathname)) {
      return;
    }

    sendJson(res, 404, {
      error: 'Not Found',
      path: pathname,
    });
  });

  server.closeDb = () => {
    if (dbInstance) {
      try {
        dbInstance.close();
      } catch {
        // ignore
      }
    }
  };

  return server;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const port = Number(process.env.PORT || 5001);
  const host = process.env.HOST || '127.0.0.1';
  const server = createAppServer({
    dbPath: process.env.SQLITE_DB_PATH || 'data/eventpulse.sqlite',
  });
  server.listen(port, host, () => {
    console.log(
      `EventPulse Build 9 SQLite API listening at http://${host}:${port} (db: ${
        process.env.SQLITE_DB_PATH || 'data/eventpulse.sqlite'
      })`
    );
  });
}
