import type { Context } from 'hono';

const PBKDF2_ITERATIONS = 100_000;
const SESSION_TTL_DAYS = 7;
export const MAX_PASSWORD_LENGTH = 128;
export const ADMIN_COOKIE = 'zaint_admin_session';

// Dummy PBKDF2 hash ป้องกัน timing side-channel เมื่อไม่พบชื่อผู้ใช้
const DUMMY_PASSWORD_HASH =
  'pbkdf2$100000$000102030405060708090a0b0c0d0e0f$000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f';

export interface AdminSessionInfo {
  sessionId: string;
  userId: number;
  csrfToken: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export async function timingSafeEqualStrings(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  return crypto.subtle.timingSafeEqual(hashA, hashB);
}

export function generateRandomHex(byteLength = 32): string {
  const arr = new Uint8Array(byteLength);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

export async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return bytesToHex(new Uint8Array(digest));
}

export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    baseKey,
    256
  );
  return `pbkdf2$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(derived))}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!password || password.length > MAX_PASSWORD_LENGTH) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 10_000 || iterations > 500_000) return false;
  const salt = hexToBytes(parts[2]);
  const expected = hexToBytes(parts[3]);
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    baseKey,
    expected.length * 8
  );
  if (derived.byteLength !== expected.byteLength) return false;
  return crypto.subtle.timingSafeEqual(derived, expected);
}

export async function verifyPasswordConstantTime(
  password: string,
  storedHash: string | null | undefined
): Promise<boolean> {
  if (!storedHash) {
    await verifyPassword(password.slice(0, MAX_PASSWORD_LENGTH) || 'dummy-check', DUMMY_PASSWORD_HASH);
    return false;
  }
  return verifyPassword(password, storedHash);
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const map: Record<string, string> = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      map[key] = decodeURIComponent(val);
    } catch {
      map[key] = val;
    }
  }
  return map;
}

export function buildSessionCookie(
  name: string,
  value: string,
  maxAgeSeconds: number,
  isHttps: boolean
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function buildClearCookie(name: string, isHttps: boolean): string {
  return buildSessionCookie(name, '', 0, isHttps);
}

export async function createAdminSession(
  db: D1Database,
  userId: number
): Promise<{ sessionId: string; csrfToken: string; maxAgeSeconds: number }> {
  const sessionId = generateRandomHex(32);
  const csrfToken = generateRandomHex(24);
  const maxAgeSeconds = SESSION_TTL_DAYS * 24 * 60 * 60;
  const nowIso = new Date().toISOString();
  const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000).toISOString();

  await db.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(nowIso).run();
  await db
    .prepare('INSERT INTO sessions (id, user_id, csrf_token, expires_at) VALUES (?, ?, ?, ?)')
    .bind(sessionId, userId, csrfToken, expiresAt)
    .run();

  return { sessionId, csrfToken, maxAgeSeconds };
}

export async function getAdminSession(
  c: Context<{ Bindings: Env }>
): Promise<AdminSessionInfo | null> {
  const cookies = parseCookies(c.req.header('cookie'));
  const sessionId = cookies[ADMIN_COOKIE];
  if (!sessionId || sessionId.length < 32) return null;

  const row = await c.env.DB.prepare(
    'SELECT id, user_id, csrf_token, expires_at FROM sessions WHERE id = ?'
  )
    .bind(sessionId)
    .first<{
      id: string;
      user_id: number;
      csrf_token: string;
      expires_at: string;
    }>();

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(sessionId).run();
    return null;
  }

  return {
    sessionId: row.id,
    userId: row.user_id,
    csrfToken: row.csrf_token,
  };
}

export async function verifyOriginAndCsrf(
  c: Context<{ Bindings: Env }>,
  expectedCsrfToken?: string
): Promise<boolean> {
  const secFetchSite = c.req.header('sec-fetch-site')?.toLowerCase();
  if (secFetchSite === 'cross-site') return false;

  const origin = c.req.header('origin');
  const referer = c.req.header('referer');
  const host = c.req.header('host');

  if (host) {
    if (origin) {
      try {
        if (new URL(origin).host !== host) return false;
      } catch {
        return false;
      }
    } else if (referer) {
      try {
        if (new URL(referer).host !== host) return false;
      } catch {
        return false;
      }
    } else if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
      return false;
    }
  }

  if (expectedCsrfToken) {
    const provided = c.req.header('x-csrf-token') || '';
    if (!provided) return false;
    return timingSafeEqualStrings(provided, expectedCsrfToken);
  }
  return true;
}

export function getClientIp(c: Context): string {
  return (
    c.req.header('cf-connecting-ip') ||
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
    'local'
  );
}

export async function checkRateLimit(
  db: D1Database,
  key: string,
  limit: number,
  windowSeconds: number
): Promise<{ allowed: boolean }> {
  const nowSec = Math.floor(Date.now() / 1000);
  const existing = await db
    .prepare('SELECT count, reset_at FROM rate_limits WHERE key = ?')
    .bind(key)
    .first<{ count: number; reset_at: number }>();

  if (!existing || existing.reset_at <= nowSec) {
    await db.batch([
      db.prepare('DELETE FROM rate_limits WHERE reset_at <= ?').bind(nowSec),
      db
        .prepare('INSERT OR REPLACE INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)')
        .bind(key, nowSec + windowSeconds),
    ]);
    return { allowed: true };
  }

  if (existing.count >= limit) {
    return { allowed: false };
  }

  await db
    .prepare('UPDATE rate_limits SET count = count + 1 WHERE key = ?')
    .bind(key)
    .run();
  return { allowed: true };
}

export function sanitizeExternalUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const u = new URL(trimmed);
    if (u.protocol === 'http:' || u.protocol === 'https:') {
      return u.toString();
    }
  } catch {
    // ignore invalid URL
  }
  return '';
}

export function sanitizeMediaOrExternalUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/media/') || trimmed.startsWith('/images/') || trimmed.startsWith('/audio/')) {
    if (trimmed.includes('..') || trimmed.includes('\\')) return '';
    return trimmed.slice(0, 240);
  }
  return sanitizeExternalUrl(trimmed);
}

export function detectAllowedMediaMime(bytes: Uint8Array, kind: 'image' | 'audio'): string | null {
  if (kind === 'image') {
    if (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    ) {
      return 'image/png';
    }
    if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return 'image/jpeg';
    }
    if (
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    ) {
      return 'image/webp';
    }
    if (
      bytes.length >= 6 &&
      bytes[0] === 0x47 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x38
    ) {
      return 'image/gif';
    }
    return null;
  }

  // audio: MP3 (ID3 or MPEG sync), WAV (RIFF..WAVE), OGG (OggS)
  if (
    bytes.length >= 3 &&
    bytes[0] === 0x49 &&
    bytes[1] === 0x44 &&
    bytes[2] === 0x33
  ) {
    return 'audio/mpeg';
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) {
    return 'audio/mpeg';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x41 &&
    bytes[10] === 0x56 &&
    bytes[11] === 0x45
  ) {
    return 'audio/wav';
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x4f &&
    bytes[1] === 0x67 &&
    bytes[2] === 0x67 &&
    bytes[3] === 0x53
  ) {
    return 'audio/ogg';
  }
  return null;
}
