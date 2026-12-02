import { desc, eq, ilike, or } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { bookings, clients, ordersAccounting } from '@/db/schema';
import { requireAdminFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = await requireAdminFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const q = req.nextUrl.searchParams.get('q')?.trim();
  const db = await getDb();

  const clientRows = await db
    .select()
    .from(clients)
    .where(
      q
        ? or(
            ilike(clients.fullName, `%${q}%`),
            ilike(clients.phone, `%${q}%`),
            ilike(clients.defaultAddress, `%${q}%`)
          )
        : undefined
    )
    .orderBy(desc(clients.createdAt))
    .limit(200);

  const allBookings = await db
    .select({
      booking: bookings,
      accounting: ordersAccounting,
    })
    .from(bookings)
    .leftJoin(ordersAccounting, eq(ordersAccounting.bookingId, bookings.id));

  const statsByClient = new Map<
    string,
    { bookingsCount: number; totalSpentUzs: number; lastVisitDate: string | null }
  >();

  for (const row of allBookings) {
    const cid = row.booking.clientId;
    const prev = statsByClient.get(cid) ?? {
      bookingsCount: 0,
      totalSpentUzs: 0,
      lastVisitDate: null,
    };
    prev.bookingsCount += 1;
    if (row.booking.status !== 'CANCELED') {
      prev.totalSpentUzs += Number(row.accounting?.totalAmountUzs ?? 0);
    }
    if (!prev.lastVisitDate || row.booking.visitDate > prev.lastVisitDate) {
      prev.lastVisitDate = row.booking.visitDate;
    }
    statsByClient.set(cid, prev);
  }

  const items = clientRows.map((c) => ({
    ...c,
    stats: statsByClient.get(c.id) ?? {
      bookingsCount: 0,
      totalSpentUzs: 0,
      lastVisitDate: null,
    },
  }));

  return NextResponse.json({ items });
}
