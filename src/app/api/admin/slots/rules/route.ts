import { asc, eq, gte } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { slotOverrides, slotRules } from '@/db/schema';
import { requireAdminFromRequest } from '@/lib/auth';
import { getTashkentNow } from '@/lib/constants';

const updateSlotsSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('update_rule'),
    id: z.coerce.number().int().positive(),
    maxBookings: z.coerce.number().int().min(0).max(20),
    isActive: z.boolean(),
  }),
  z.object({
    action: z.literal('add_override'),
    overrideDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    timeSlot: z
      .string()
      .regex(/^\d{2}:\d{2}-\d{2}:\d{2}$/)
      .nullable()
      .optional(),
    maxBookings: z.coerce.number().int().min(0).max(20).default(0),
    reason: z.string().trim().max(120).optional().nullable(),
  }),
  z.object({
    action: z.literal('delete_override'),
    id: z.coerce.number().int().positive(),
  }),
]);

export async function GET(req: NextRequest) {
  const session = await requireAdminFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = await getDb();
  const { dateStr: today } = getTashkentNow();

  const [rules, overrides] = await Promise.all([
    db
      .select()
      .from(slotRules)
      .orderBy(asc(slotRules.dayOfWeek), asc(slotRules.startTime)),
    db
      .select()
      .from(slotOverrides)
      .where(gte(slotOverrides.overrideDate, today))
      .orderBy(asc(slotOverrides.overrideDate)),
  ]);

  return NextResponse.json({ rules, overrides });
}

export async function PUT(req: NextRequest) {
  const session = await requireAdminFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateSlotsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = await getDb();
  const data = parsed.data;

  if (data.action === 'update_rule') {
    const [updated] = await db
      .update(slotRules)
      .set({
        maxBookings: data.maxBookings,
        isActive: data.isActive,
      })
      .where(eq(slotRules.id, data.id))
      .returning();
    return NextResponse.json({ rule: updated });
  }

  if (data.action === 'add_override') {
    const [inserted] = await db
      .insert(slotOverrides)
      .values({
        overrideDate: data.overrideDate,
        timeSlot: data.timeSlot ?? null,
        maxBookings: data.maxBookings,
        reason: data.reason ?? null,
      })
      .returning();
    return NextResponse.json({ override: inserted });
  }

  await db.delete(slotOverrides).where(eq(slotOverrides.id, data.id));
  return NextResponse.json({ ok: true });
}
