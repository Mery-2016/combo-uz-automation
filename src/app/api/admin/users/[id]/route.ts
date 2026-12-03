import { and, eq, ne } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { ADMIN_ROLES, admins } from '@/db/schema';
import { hashPassword } from '@/lib/auth';
import { requireRoleFromRequest } from '@/lib/rbac-server';

const patchUserSchema = z.object({
  role: z.enum(ADMIN_ROLES).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(6, 'Пароль минимум 6 символов').max(128).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRoleFromRequest(req, ['owner']);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: 'Некорректный ID пользователя' }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Ошибка валидации', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = await getDb();
  const [target] = await db.select().from(admins).where(eq(admins.id, id)).limit(1);
  if (!target) {
    return NextResponse.json({ error: 'Пользователь не найден' }, { status: 404 });
  }

  const nextRole = parsed.data.role ?? target.role;
  const nextActive = parsed.data.isActive ?? target.isActive;

  // Guard: keep at least one active owner account
  if (target.role === 'owner' && target.isActive && (nextRole !== 'owner' || !nextActive)) {
    const otherActiveOwners = await db
      .select({ id: admins.id })
      .from(admins)
      .where(
        and(eq(admins.role, 'owner'), eq(admins.isActive, true), ne(admins.id, id))
      )
      .limit(1);

    if (otherActiveOwners.length === 0) {
      return NextResponse.json(
        { error: 'Нельзя отключить или понизить единственного активного владельца' },
        { status: 400 }
      );
    }
  }

  const updateValues: Partial<typeof admins.$inferInsert> = {
    role: nextRole,
    isActive: nextActive,
  };
  if (parsed.data.password) {
    updateValues.passwordHash = await hashPassword(parsed.data.password);
  }

  const [updated] = await db
    .update(admins)
    .set(updateValues)
    .where(eq(admins.id, id))
    .returning({
      id: admins.id,
      login: admins.login,
      role: admins.role,
      isActive: admins.isActive,
      createdAt: admins.createdAt,
    });

  return NextResponse.json({ user: updated });
}
