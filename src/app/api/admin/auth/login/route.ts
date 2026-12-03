import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { admins } from '@/db/schema';
import {
  ADMIN_SESSION_COOKIE,
  checkLoginRateLimit,
  clearLoginRateLimit,
  getClientIp,
  recordFailedLogin,
  signAdminToken,
  verifyPassword,
} from '@/lib/auth';

const loginSchema = z.object({
  login: z.string().trim().min(1).max(64),
  password: z.string().min(1).max(128),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkLoginRateLimit(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Слишком много попыток входа. Повторите через ${rate.retryAfterSec} сек.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Введите логин и пароль' }, { status: 400 });
    }

    const db = await getDb();
    const [admin] = await db
      .select()
      .from(admins)
      .where(eq(admins.login, parsed.data.login))
      .limit(1);

    if (!admin) {
      recordFailedLogin(ip);
      return NextResponse.json({ error: 'Неверный логин или пароль' }, { status: 401 });
    }

    if (!admin.isActive) {
      return NextResponse.json(
        { error: 'Учётная запись отключена владельцем' },
        { status: 403 }
      );
    }

    const ok = await verifyPassword(parsed.data.password, admin.passwordHash);
    if (!ok) {
      recordFailedLogin(ip);
      return NextResponse.json({ error: 'Неверный логин или пароль' }, { status: 401 });
    }

    clearLoginRateLimit(ip);
    const token = await signAdminToken({
      sub: admin.id,
      login: admin.login,
      role: admin.role,
    });

    const res = NextResponse.json({
      ok: true,
      admin: { id: admin.id, login: admin.login, role: admin.role },
    });

    res.cookies.set(ADMIN_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error('[POST /api/admin/auth/login] Error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
