import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import type { NextRequest } from 'next/server';
import { ADMIN_ROLES, type AdminRole } from '@/db/schema';
import {
  ADMIN_SESSION_COOKIE,
  getAdminRouteSlug,
  isValidAdminSlug,
} from './auth-constants';

export { ADMIN_SESSION_COOKIE, getAdminRouteSlug, isValidAdminSlug };

export interface AdminSessionPayload {
  sub: string;
  login: string;
  role: AdminRole;
}

function getJwtSecretBytes(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET must be set and at least 32 characters in production');
    }
    return new TextEncoder().encode('dev-fallback-jwt-secret-key-at-least-32-chars');
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function signAdminToken(payload: AdminSessionPayload): Promise<string> {
  return new SignJWT({ login: payload.login, role: payload.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getJwtSecretBytes());
}

export async function verifyAdminToken(token: string): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes());
    if (
      !payload.sub ||
      typeof payload.login !== 'string' ||
      typeof payload.role !== 'string' ||
      !ADMIN_ROLES.includes(payload.role as AdminRole)
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      login: payload.login,
      role: payload.role as AdminRole,
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

export async function requireAdminFromRequest(
  req: NextRequest
): Promise<AdminSessionPayload | null> {
  const token = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

// In-memory brute-force protection: max 5 failed attempts per IP per 15 minutes
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;

type AttemptBucket = { count: number; resetAt: number };

const globalRateLimit = globalThis as unknown as {
  __comboLoginRateLimit?: Map<string, AttemptBucket>;
};

function getRateMap(): Map<string, AttemptBucket> {
  if (!globalRateLimit.__comboLoginRateLimit) {
    globalRateLimit.__comboLoginRateLimit = new Map();
  }
  return globalRateLimit.__comboLoginRateLimit;
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.headers.get('x-real-ip') || '127.0.0.1';
}

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const map = getRateMap();
  const now = Date.now();
  const entry = map.get(ip);
  if (!entry) return { allowed: true, retryAfterSec: 0 };
  if (now >= entry.resetAt) {
    map.delete(ip);
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedLogin(ip: string): void {
  const map = getRateMap();
  const now = Date.now();
  const entry = map.get(ip);
  if (!entry || now >= entry.resetAt) {
    map.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearLoginRateLimit(ip: string): void {
  getRateMap().delete(ip);
}
