import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { admins } from '@/db/schema';
import { ADMIN_SESSION_COOKIE, requireAdminFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = await requireAdminFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = await getDb();
  const [account] = await db
    .select({
      id: admins.id,
      login: admins.login,
      role: admins.role,
      isActive: admins.isActive,
    })
    .from(admins)
    .where(eq(admins.id, session.sub))
    .limit(1);

  if (!account || !account.isActive) {
    const res = NextResponse.json({ error: 'Account inactive' }, { status: 401 });
    res.cookies.delete(ADMIN_SESSION_COOKIE);
    return res;
  }

  return NextResponse.json({
    admin: {
      id: account.id,
      login: account.login,
      role: account.role,
    },
  });
}
