import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { NextRequest } from 'next/server';

const ADMIN_COOKIE_NAME = 'fn_admin_session';

interface AdminCredentialRecord {
  salt: string;
  passwordHash: string;
  sessionSecret: string;
  createdAt: string;
}

const ADMIN_CREDENTIAL_FILE = process.env.VERCEL
  ? path.join('/tmp', 'flash-newss-admin-auth.json')
  : path.join(process.cwd(), '.data', 'admin-auth.json');

declare global {
  var __flashNewssAdminSessionSecret: string | undefined;
  var __flashNewssAdminRecord: AdminCredentialRecord | undefined;
}

function getOrLoadAdminRecord(): AdminCredentialRecord | null {
  if (globalThis.__flashNewssAdminRecord) {
    return globalThis.__flashNewssAdminRecord;
  }
  try {
    if (fs.existsSync(ADMIN_CREDENTIAL_FILE)) {
      const parsed = JSON.parse(
        fs.readFileSync(ADMIN_CREDENTIAL_FILE, 'utf-8')
      ) as Partial<AdminCredentialRecord>;
      if (
        typeof parsed.salt === 'string' &&
        typeof parsed.passwordHash === 'string' &&
        typeof parsed.sessionSecret === 'string'
      ) {
        const record: AdminCredentialRecord = {
          salt: parsed.salt,
          passwordHash: parsed.passwordHash,
          sessionSecret: parsed.sessionSecret,
          createdAt:
            typeof parsed.createdAt === 'string'
              ? parsed.createdAt
              : new Date().toISOString(),
        };
        globalThis.__flashNewssAdminRecord = record;
        return record;
      }
    }
  } catch {
    // Ignore read errors
  }
  return null;
}

function saveAdminRecord(record: AdminCredentialRecord) {
  globalThis.__flashNewssAdminRecord = record;
  try {
    const dir = path.dirname(ADMIN_CREDENTIAL_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmp = `${ADMIN_CREDENTIAL_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(record, null, 2), {
      encoding: 'utf-8',
      mode: 0o600,
    });
    fs.renameSync(tmp, ADMIN_CREDENTIAL_FILE);
  } catch {
    // Keep in-memory fallback in restricted filesystems
  }
}

function getSessionSecret(): string {
  const fromEnv =
    process.env.SESSION_SECRET?.trim() ||
    process.env.ADMIN_API_SECRET?.trim() ||
    process.env.STUDIO_ADMIN_PASSCODE?.trim();
  if (fromEnv) return fromEnv;

  const existingRecord = getOrLoadAdminRecord();
  if (existingRecord?.sessionSecret) return existingRecord.sessionSecret;

  if (!globalThis.__flashNewssAdminSessionSecret) {
    globalThis.__flashNewssAdminSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalThis.__flashNewssAdminSessionSecret;
}

export function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function hashPasscodeScrypt(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

export function isAdminConfigured(): boolean {
  if (
    process.env.ADMIN_API_SECRET?.trim() ||
    process.env.STUDIO_ADMIN_PASSCODE?.trim()
  ) {
    return true;
  }
  return getOrLoadAdminRecord() !== null;
}

export function claimFirstRunAdminPasscode(passcode: string): {
  ok: boolean;
  error?: string;
} {
  if (isAdminConfigured()) {
    return {
      ok: false,
      error: 'Administrator credentials are already configured.',
    };
  }
  const clean = passcode.trim();
  if (clean.length < 10) {
    return {
      ok: false,
      error: 'Admin passcode must be at least 10 characters long.',
    };
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPasscodeScrypt(clean, salt);
  const sessionSecret = getSessionSecret();
  saveAdminRecord({
    salt,
    passwordHash,
    sessionSecret,
    createdAt: new Date().toISOString(),
  });
  return { ok: true };
}

export function verifyAdminPasscode(candidate: string): boolean {
  const clean = candidate.trim();
  if (!clean) return false;

  const envSecrets = [
    process.env.ADMIN_API_SECRET?.trim(),
    process.env.STUDIO_ADMIN_PASSCODE?.trim(),
  ].filter((s): s is string => Boolean(s));

  for (const secret of envSecrets) {
    if (safeTimingEqual(clean, secret)) {
      return true;
    }
  }

  const record = getOrLoadAdminRecord();
  if (record) {
    const computed = hashPasscodeScrypt(clean, record.salt);
    return safeTimingEqual(computed, record.passwordHash);
  }

  return false;
}

export function createAdminSessionToken(ttlMs = 12 * 60 * 60 * 1000): string {
  const exp = Date.now() + ttlMs;
  const payload = Buffer.from(
    JSON.stringify({ role: 'editorial-admin', exp }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined | null): boolean {
  if (!token || typeof token !== 'string') return false;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return false;
  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!payload || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');

  if (!safeTimingEqual(sig, expectedSig)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf-8')
    ) as { role?: string; exp?: number };
    if (parsed.role !== 'editorial-admin') return false;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}

export function extractBearerToken(req: NextRequest): string | null {
  const auth = req.headers.get('authorization')?.trim();
  if (!auth) return null;
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

export function isRequestAdminAuthorized(req: NextRequest): boolean {
  const bearer = extractBearerToken(req);
  if (bearer && verifyAdminPasscode(bearer)) {
    return true;
  }
  const cookieToken = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(cookieToken);
}

export function isRequestCronOrAdminAuthorized(req: NextRequest): boolean {
  if (isRequestAdminAuthorized(req)) return true;
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) return false;
  const bearer = extractBearerToken(req);
  return Boolean(bearer && safeTimingEqual(bearer, cronSecret));
}

export { ADMIN_COOKIE_NAME };

// ── Security Input & URL Sanitization Helpers ───────────────────────────────

const UNSAFE_HTML_OR_SCRIPT_PATTERN =
  /(<\s*script\b|<\/\s*script|javascript:|vbscript:|data:text\/html|on(?:error|load|click|mouseover|focus)\s*=)/i;

const PRIVATE_OR_LOOPBACK_HOSTS =
  /^(?:localhost|0\.0\.0\.0|127(?:\.\d{1,3}){3}|10(?:\.\d{1,3}){3}|169\.254(?:\.\d{1,3}){2}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2}|::1|\[::1\]|.*\.local)$/i;

export function containsUnsafeMarkup(value: string): boolean {
  return UNSAFE_HTML_OR_SCRIPT_PATTERN.test(value);
}

export function isSafePublicHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (!/^https?:$/i.test(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || PRIVATE_OR_LOOPBACK_HOSTS.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

export function isSafeImageReference(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || containsUnsafeMarkup(trimmed)) return false;
  if (trimmed.startsWith('/')) {
    return /^\/(?:images|api\/media)\/[a-z0-9][a-z0-9._/-]*\.(?:jpe?g|png|webp)$/i.test(
      trimmed
    );
  }
  return isSafePublicHttpUrl(trimmed);
}

export function sanitizePlainText(input: string, maxLength = 2000): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}
