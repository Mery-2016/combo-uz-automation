import { desc, eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { bookings, clients } from '@/db/schema';
import { getCatalogSystems } from '@/lib/catalog';
import { verifyTelegramInitData } from '@/lib/telegram-webapp';

export async function GET(req: NextRequest) {
  const initData =
    req.headers.get('x-telegram-init-data') || req.nextUrl.searchParams.get('initData') || '';
  const verified = verifyTelegramInitData(initData);

  if (!verified.valid || !verified.user) {
    return NextResponse.json({
      verified: false,
      telegramUser: null,
      client: null,
      bookings: [],
    });
  }

  const db = await getDb();
  const [client] = await db
    .select()
    .from(clients)
    .where(eq(clients.telegramId, verified.user.id))
    .limit(1);

  if (!client) {
    return NextResponse.json({
      verified: true,
      telegramUser: verified.user,
      client: null,
      bookings: [],
    });
  }

  const [bookingRows, catalog] = await Promise.all([
    db
      .select()
      .from(bookings)
      .where(eq(bookings.clientId, client.id))
      .orderBy(desc(bookings.createdAt))
      .limit(20),
    getCatalogSystems({ includeInactive: true }),
  ]);

  const titleBySlug = new Map(catalog.map((c) => [c.id, c.title]));

  return NextResponse.json({
    verified: true,
    telegramUser: verified.user,
    client: {
      id: client.id,
      fullName: client.fullName,
      phone: client.phone,
      language: client.language,
      defaultDistrict: client.defaultDistrict,
      defaultAddress: client.defaultAddress,
    },
    bookings: bookingRows.map((b) => ({
      id: b.id,
      visitDate: b.visitDate,
      timeSlot: b.timeSlot,
      district: b.district,
      address: b.address,
      productInterest: b.productInterest,
      productTitle: titleBySlug.get(b.productInterest) ?? null,
      status: b.status,
      clientNote: b.clientNote,
      createdAt: b.createdAt,
    })),
  });
}
