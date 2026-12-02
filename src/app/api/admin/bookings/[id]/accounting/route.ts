import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import {
  bookings,
  ordersAccounting,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from '@/db/schema';
import { requireAdminFromRequest } from '@/lib/auth';

const accountingSchema = z.object({
  windowsCount: z.coerce.number().int().min(0).max(500),
  totalAreaSqm: z.coerce.number().min(0).max(10000),
  fabricCode: z.string().trim().max(80).nullable().optional(),
  totalAmountUzs: z.coerce.number().int().min(0),
  prepaymentUzs: z.coerce.number().int().min(0),
  materialCostUzs: z.coerce.number().int().min(0),
  paymentMethod: z.enum(PAYMENT_METHODS),
  paymentStatus: z.enum(PAYMENT_STATUSES),
});

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const bookingId = Number(id);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    return NextResponse.json({ error: 'Invalid booking id' }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = accountingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = await getDb();
  const [booking] = await db
    .select({ id: bookings.id })
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) {
    return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
  }

  const data = parsed.data;
  const closedAt = data.paymentStatus === 'paid' ? new Date() : null;

  const existing = await db
    .select()
    .from(ordersAccounting)
    .where(eq(ordersAccounting.bookingId, bookingId))
    .limit(1);

  if (existing.length === 0) {
    const [inserted] = await db
      .insert(ordersAccounting)
      .values({
        bookingId,
        windowsCount: data.windowsCount,
        totalAreaSqm: data.totalAreaSqm.toFixed(2),
        fabricCode: data.fabricCode ?? null,
        totalAmountUzs: data.totalAmountUzs,
        prepaymentUzs: data.prepaymentUzs,
        materialCostUzs: data.materialCostUzs,
        paymentMethod: data.paymentMethod,
        paymentStatus: data.paymentStatus,
        closedAt,
      })
      .returning();
    return NextResponse.json({ accounting: inserted });
  }

  const [updated] = await db
    .update(ordersAccounting)
    .set({
      windowsCount: data.windowsCount,
      totalAreaSqm: data.totalAreaSqm.toFixed(2),
      fabricCode: data.fabricCode ?? null,
      totalAmountUzs: data.totalAmountUzs,
      prepaymentUzs: data.prepaymentUzs,
      materialCostUzs: data.materialCostUzs,
      paymentMethod: data.paymentMethod,
      paymentStatus: data.paymentStatus,
      closedAt: closedAt ?? existing[0].closedAt,
    })
    .where(eq(ordersAccounting.bookingId, bookingId))
    .returning();

  return NextResponse.json({ accounting: updated });
}
