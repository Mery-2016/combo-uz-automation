import { asc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { specialists } from '@/db/schema';
import { getNearestAvailableSlot } from '@/lib/slots';

export async function GET() {
  try {
    const db = await getDb();
    const rows = await db
      .select()
      .from(specialists)
      .where(eq(specialists.isActive, true))
      .orderBy(asc(specialists.id));

    const items = await Promise.all(
      rows.map(async (s) => {
        const nearest = await getNearestAvailableSlot(14, s.id);
        return {
          id: s.id,
          fullName: s.fullName,
          roleTitleRu: s.roleTitleRu,
          roleTitleUz: s.roleTitleUz,
          specialty: s.specialty,
          districts: s.districts,
          experienceYears: s.experienceYears,
          bioRu: s.bioRu,
          bioUz: s.bioUz,
          nearestSlot: nearest,
        };
      })
    );

    return NextResponse.json({ items });
  } catch (err) {
    console.error('[GET /api/public/specialists] Error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
