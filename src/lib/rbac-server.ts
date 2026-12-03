import { NextResponse, type NextRequest } from 'next/server';
import type { AdminRole } from '@/db/schema';
import { requireAdminFromRequest, type AdminSessionPayload } from './auth';
import { canAccessFinance, ROLE_META } from './rbac';

export { canAccessFinance, ROLE_META };

export async function requireRoleFromRequest(
  req: NextRequest,
  allowedRoles: readonly AdminRole[]
): Promise<
  | { session: AdminSessionPayload; errorResponse: null }
  | { session: null; errorResponse: NextResponse }
> {
  const session = await requireAdminFromRequest(req);
  if (!session) {
    return {
      session: null,
      errorResponse: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }

  if (!allowedRoles.includes(session.role)) {
    const roleName = ROLE_META[session.role]?.label || session.role;
    return {
      session: null,
      errorResponse: NextResponse.json(
        {
          error: `Доступ запрещён для роли «${roleName}». Недостаточно прав.`,
        },
        { status: 403 }
      ),
    };
  }

  return { session, errorResponse: null };
}
