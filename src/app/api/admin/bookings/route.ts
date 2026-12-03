import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import {
  bookings,
  BOOKING_STATUSES,
  CLIENT_LANGUAGES,
  clients,
  ordersAccounting,
  type ProductInterest,
  specialists,
} from '@/db/schema';
import { normalizeUzPhone, TASHKENT_DISTRICTS } from '@/lib/constants';
import { canAccessFinance, requireRoleFromRequest } from '@/lib/rbac-server';
import { createBookingAtomic, SlotUnavailableError } from '@/lib/slots';

const manualBookingSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(9).max(30),
  language: z.enum(CLIENT_LANGUAGES).optional().default('ru'),
  district: z.enum(TASHKENT_DISTRICTS),
  address: z.string().trim().min(3).max(300),
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().regex(/^\d{2}:\d{2}-\d{2}:\d{2}$/),
  productInterest: z.string().trim().min(1).max(32),
  specialistId: z.coerce.number().int().positive().nullable().optional(),
  clientNote: z.string().trim().max(500).optional().nullable(),
  adminNote: z.string().trim().max(500).optional().nullable(),
  skipAvailabilityCheck: z.boolean().optional().default(true),
});

export async function GET(req: NextRequest) {
  const auth = await requireRoleFromRequest(req, ['owner', 'manager', 'client']);
  if (auth.errorResponse) return auth.errorResponse;
  const session = auth.session;

  try {
    const sp = req.nextUrl.searchParams;
    const status = sp.get('status');
    const district = sp.get('district');
    const date = sp.get('date');
    const q = sp.get('q')?.trim();

    const conditions = [];
    if (status && BOOKING_STATUSES.includes(status as (typeof BOOKING_STATUSES)[number])) {
      conditions.push(eq(bookings.status, status as (typeof BOOKING_STATUSES)[number]));
    }
    if (district && district !== 'ALL') {
      conditions.push(eq(bookings.district, district));
    }
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      conditions.push(eq(bookings.visitDate, date));
    }
    if (q) {
      const numericId = Number(q.replace('#', ''));
      const pattern = `%${q}%`;
      if (Number.isInteger(numericId) && numericId > 0) {
        conditions.push(
          or(
            eq(bookings.id, numericId),
            ilike(clients.fullName, pattern),
            ilike(clients.phone, pattern),
            ilike(bookings.address, pattern)
          )
        );
      } else {
        conditions.push(
          or(
            ilike(clients.fullName, pattern),
            ilike(clients.phone, pattern),
            ilike(bookings.address, pattern)
          )
        );
      }
    }

    const db = await getDb();
    const rows = await db
      .select({
        booking: bookings,
        client: clients,
        specialist: specialists,
        accounting: ordersAccounting,
      })
      .from(bookings)
      .innerJoin(clients, eq(bookings.clientId, clients.id))
      .leftJoin(specialists, eq(bookings.specialistId, specialists.id))
      .leftJoin(ordersAccounting, eq(ordersAccounting.bookingId, bookings.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(bookings.visitDate), desc(bookings.createdAt))
      .limit(200);

    const includeFinance = canAccessFinance(session.role);
    return NextResponse.json({
      items: rows.map((r) => ({
        ...r,
        accounting: includeFinance ? r.accounting : null,
      })),
    });
  } catch (err) {
    console.error('[GET /api/admin/bookings] Error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireRoleFromRequest(req, ['owner', 'manager']);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json().catch(() => null);
    const parsed = manualBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Ошибка валидации', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const normalized = normalizeUzPhone(parsed.data.phone);
    if (!normalized) {
      return NextResponse.json({ error: 'Некорректный номер +998' }, { status: 400 });
    }

    const result = await createBookingAtomic({
      ...parsed.data,
      productInterest: parsed.data.productInterest as ProductInterest,
      phone: normalized,
      source: 'manual',
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof SlotUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    console.error('[POST /api/admin/bookings] Error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
