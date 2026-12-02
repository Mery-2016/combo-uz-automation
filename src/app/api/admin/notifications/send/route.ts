import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { bookings, clients } from '@/db/schema';
import { requireAdminFromRequest } from '@/lib/auth';
import { notifyClient } from '@/lib/notifications';

const sendNotificationSchema = z.object({
  bookingId: z.coerce.number().int().positive(),
  message: z.string().trim().min(1).max(2000),
});

export async function POST(req: NextRequest) {
  const session = await requireAdminFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = sendNotificationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const db = await getDb();
  const [row] = await db
    .select({ booking: bookings, client: clients })
    .from(bookings)
    .innerJoin(clients, eq(bookings.clientId, clients.id))
    .where(eq(bookings.id, parsed.data.bookingId))
    .limit(1);

  if (!row) {
    return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
  }

  const log = await notifyClient({
    bookingId: row.booking.id,
    clientId: row.client.id,
    telegramId: row.client.telegramId,
    language: row.client.language,
    eventType: 'CUSTOM_MESSAGE',
    text: parsed.data.message,
  });

  return NextResponse.json({ log });
}
