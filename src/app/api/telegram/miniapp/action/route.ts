import { and, eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { bookings, clients } from '@/db/schema';
import { formatDateDots } from '@/lib/constants';
import { notifyAdminAlert, notifyClient } from '@/lib/notifications';
import { verifyTelegramInitData } from '@/lib/telegram-webapp';

const actionSchema = z.object({
  initData: z.string().optional().default(''),
  bookingId: z.coerce.number().int().positive(),
  action: z.enum(['confirm', 'reschedule', 'cancel']),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const headerInit = req.headers.get('x-telegram-init-data') || '';
  const verified = verifyTelegramInitData(parsed.data.initData || headerInit);
  if (!verified.valid || !verified.user) {
    return NextResponse.json(
      { error: 'Требуется открытие внутри Telegram Mini App' },
      { status: 401 }
    );
  }

  const db = await getDb();
  const [row] = await db
    .select({ booking: bookings, client: clients })
    .from(bookings)
    .innerJoin(clients, eq(bookings.clientId, clients.id))
    .where(
      and(
        eq(bookings.id, parsed.data.bookingId),
        eq(clients.telegramId, verified.user.id)
      )
    )
    .limit(1);

  if (!row) {
    return NextResponse.json({ error: 'Заявка не найдена' }, { status: 404 });
  }

  const lang = row.client.language;
  const bookingId = row.booking.id;

  if (parsed.data.action === 'confirm') {
    await db
      .update(bookings)
      .set({ status: 'CONFIRMED', updatedAt: new Date() })
      .where(eq(bookings.id, bookingId));

    await Promise.allSettled([
      notifyClient({
        bookingId,
        clientId: row.client.id,
        telegramId: verified.user.id,
        language: lang,
        eventType: 'STATUS_CHANGED',
        text:
          lang === 'uz'
            ? `<b>COMBO.UZ | Ariza #${bookingId}</b>\nTashrif vaqtingiz tasdiqlandi: ${formatDateDots(row.booking.visitDate)}, ${row.booking.timeSlot.replace('-', '–')}.`
            : `<b>COMBO.UZ | Заявка #${bookingId}</b>\nВы подтвердили время выезда: ${formatDateDots(row.booking.visitDate)}, ${row.booking.timeSlot.replace('-', '–')}.`,
      }),
      notifyAdminAlert({
        bookingId,
        clientId: row.client.id,
        eventType: 'STATUS_CHANGED',
        text: `Клиент подтвердил время по заявке #${bookingId} из Mini App (${row.client.fullName}).`,
      }),
    ]);

    return NextResponse.json({ ok: true, status: 'CONFIRMED' });
  }

  if (parsed.data.action === 'cancel') {
    await db
      .update(bookings)
      .set({ status: 'CANCELED', updatedAt: new Date() })
      .where(eq(bookings.id, bookingId));

    await Promise.allSettled([
      notifyClient({
        bookingId,
        clientId: row.client.id,
        telegramId: verified.user.id,
        language: lang,
        eventType: 'STATUS_CHANGED',
        text:
          lang === 'uz'
            ? `<b>COMBO.UZ | Ariza #${bookingId}</b> bekor qilindi.`
            : `<b>COMBO.UZ | Заявка #${bookingId}</b> отменена.`,
      }),
      notifyAdminAlert({
        bookingId,
        clientId: row.client.id,
        eventType: 'STATUS_CHANGED',
        text: `<b>Отмена из Mini App</b>: заявка #${bookingId} (${row.client.fullName}, ${row.client.phone}).`,
      }),
    ]);

    return NextResponse.json({ ok: true, status: 'CANCELED' });
  }

  await Promise.allSettled([
    notifyClient({
      bookingId,
      clientId: row.client.id,
      telegramId: verified.user.id,
      language: lang,
      eventType: 'TIME_CHANGED',
      text:
        lang === 'uz'
          ? `<b>COMBO.UZ | Ariza #${bookingId}</b>\nVaqtni ko‘chirish so‘rovingiz qabul qilindi. Menejer tez orada siz bilan bog‘lanadi.`
          : `<b>COMBO.UZ | Заявка #${bookingId}</b>\nЗапрос на перенос времени принят. Менеджер свяжется с вами для выбора нового слота.`,
    }),
    notifyAdminAlert({
      bookingId,
      clientId: row.client.id,
      eventType: 'TIME_CHANGED',
      text: `<b>Запрос переноса из Mini App</b> по заявке #${bookingId} (${row.client.fullName}, ${row.client.phone}).`,
    }),
  ]);

  return NextResponse.json({ ok: true, status: row.booking.status });
}
