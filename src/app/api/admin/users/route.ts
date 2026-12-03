import { asc } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { ADMIN_ROLES, admins } from '@/db/schema';
import { hashPassword } from '@/lib/auth';
import { requireRoleFromRequest } from '@/lib/rbac-server';

const createUserSchema = z.object({
  login: z
    .string()
    .trim()
    .min(2, 'Минимум 2 символа')
    .max(64)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Только латиница, цифры, ., _, -'),
  password: z.string().min(6, 'Пароль минимум 6 символов').max(128),
  role: z.enum(ADMIN_ROLES),
  isActive: z.boolean().optional().default(true),
});

export async function GET(req: NextRequest) {
  const auth = await requireRoleFromRequest(req, ['owner']);
  if (auth.errorResponse) return auth.errorResponse;

  const db = await getDb();
  const rows = await db
    .select({
      id: admins.id,
      login: admins.login,
      role: admins.role,
      isActive: admins.isActive,
      createdAt: admins.createdAt,
    })
    .from(admins)
    .orderBy(asc(admins.createdAt));

  return NextResponse.json({ items: rows });
}

export async function POST(req: NextRequest) {
  const auth = await requireRoleFromRequest(req, ['owner']);
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json().catch(() => null);
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Ошибка валидации', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = await getDb();
  const passwordHash = await hashPassword(parsed.data.password);

  try {
    const [created] = await db
      .insert(admins)
      .values({
        login: parsed.data.login,
        passwordHash,
        role: parsed.data.role,
        isActive: parsed.data.isActive,
      })
      .returning({
        id: admins.id,
        login: admins.login,
        role: admins.role,
        isActive: admins.isActive,
        createdAt: admins.createdAt,
      });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Пользователь с таким логином уже существует' },
      { status: 409 }
    );
  }
}
