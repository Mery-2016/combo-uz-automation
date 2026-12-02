import { asc, eq, sql } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { bookings, specialists } from '@/db/schema';
import { requireAdminFromRequest } from '@/lib/auth';

const createSpecialistSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  roleTitleRu: z.string().trim().min(2).max(120),
  roleTitleUz: z.string().trim().min(2).max(120),
  specialty: z.string().trim().max(64).default('all'),
  districts: z.string().trim().default('ALL'),
  experienceYears: z.coerce.number().int().min(0).max(50).default(3),
  phone: z.string().trim().max(20).nullable().optional(),
  bioRu: z.string().trim().max(500).nullable().optional(),
  bioUz: z.string().trim().max(500).nullable().optional(),
});

export async function GET(req: NextRequest) {
  const session = await requireAdminFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = await getDb();
  const [rows, counts] = await Promise.all([
    db.select().from(specialists).orderBy(asc(specialists.id)),
    db
      .select({
        specialistId: bookings.specialistId,
        count: sql<number>`count(*)::int`,
      })
      .from(bookings)
      .groupBy(bookings.specialistId),
  ]);

  const countMap = new Map<number, number>();
  for (const c of counts) {
    if (c.specialistId !== null) {
      countMap.set(c.specialistId, Number(c.count));
    }
  }

  return NextResponse.json({
    items: rows.map((s) => ({
      ...s,
      bookingsCount: countMap.get(s.id) ?? 0,
    })),
  });
}

export async function POST(req: NextRequest) {
  const session = await requireAdminFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createSpecialistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Ошибка валидации', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = await getDb();
  const [created] = await db
    .insert(specialists)
    .values({
      fullName: parsed.data.fullName,
      roleTitleRu: parsed.data.roleTitleRu,
      roleTitleUz: parsed.data.roleTitleUz,
      specialty: parsed.data.specialty,
      districts: parsed.data.districts,
      experienceYears: parsed.data.experienceYears,
      phone: parsed.data.phone ?? null,
      bioRu: parsed.data.bioRu ?? null,
      bioUz: parsed.data.bioUz ?? null,
      isActive: true,
    })
    .returning();

  return NextResponse.json({ specialist: created }, { status: 201 });
}
