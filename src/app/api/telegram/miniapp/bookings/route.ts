import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { CLIENT_LANGUAGES, type ProductInterest } from '@/db/schema';
import { normalizeUzPhone, TASHKENT_DISTRICTS } from '@/lib/constants';
import {
  buildBookingCreatedClientMessage,
  notifyAdminNewBooking,
  notifyClient,
} from '@/lib/notifications';
import { createBookingAtomic, SlotUnavailableError } from '@/lib/slots';
import { verifyTelegramInitData } from '@/lib/telegram-webapp';

const miniAppBookingSchema = z.object({
  initData: z.string().optional().default(''),
  fullName: z.string().trim().min(2, 'Введите имя').max(120),
  phone: z.string().trim().min(9, 'Введите номер телефона').max(30),
  language: z.enum(CLIENT_LANGUAGES).optional().default('ru'),
  district: z.enum(TASHKENT_DISTRICTS),
  address: z.string().trim().min(4, 'Введите адрес в Ташкенте').max(300),
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Неверный формат даты'),
  timeSlot: z.string().regex(/^\d{2}:\d{2}-\d{2}:\d{2}$/, 'Неверный формат слота'),
  productInterest: z.string().trim().min(1).max(32),
  clientNote: z.string().trim().max(500).optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const parsed = miniAppBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Ошибка валидации формы', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const normalizedPhone = normalizeUzPhone(parsed.data.phone);
    if (!normalizedPhone) {
      return NextResponse.json(
        { error: 'Некорректный формат телефона (+998 XX XXX XX XX)' },
        { status: 400 }
      );
    }

    const headerInit = req.headers.get('x-telegram-init-data') || '';
    const verified = verifyTelegramInitData(parsed.data.initData || headerInit);
    const telegramId = verified.valid && verified.user ? verified.user.id : null;
    const telegramUsername = verified.valid && verified.user ? verified.user.username ?? null : null;

    const { booking, client } = await createBookingAtomic({
      fullName: parsed.data.fullName,
      phone: normalizedPhone,
      language: parsed.data.language,
      district: parsed.data.district,
      address: parsed.data.address,
      visitDate: parsed.data.visitDate,
      timeSlot: parsed.data.timeSlot,
      productInterest: parsed.data.productInterest as ProductInterest,
      specialistId: null,
      clientNote: parsed.data.clientNote ?? null,
      source: 'telegram',
      telegramId,
      telegramUsername,
    });

    const targetTelegramId = client.telegramId ?? telegramId;

    await Promise.allSettled([
      notifyAdminNewBooking({
        bookingId: booking.id,
        clientId: client.id,
        clientName: client.fullName,
        phone: client.phone,
        district: booking.district,
        address: booking.address,
        visitDate: booking.visitDate,
        timeSlot: booking.timeSlot,
        productInterest: booking.productInterest,
        specialistName: null,
        source: 'telegram_miniapp',
        note: booking.clientNote,
      }),
      targetTelegramId
        ? notifyClient({
            bookingId: booking.id,
            clientId: client.id,
            telegramId: targetTelegramId,
            language: client.language,
            eventType: 'CREATED',
            text: buildBookingCreatedClientMessage({
              bookingId: booking.id,
              language: client.language,
              visitDate: booking.visitDate,
              timeSlot: booking.timeSlot,
              address: booking.address,
              productInterest: booking.productInterest,
              specialistName: null,
            }),
          })
        : Promise.resolve(),
    ]);

    const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'bazaklientov_bot';
    return NextResponse.json(
      {
        bookingId: booking.id,
        visitDate: booking.visitDate,
        timeSlot: booking.timeSlot,
        telegramLinked: Boolean(targetTelegramId),
        telegramDeeplink: `https://t.me/${botUsername}?start=booking_${booking.id}`,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof SlotUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    console.error('[POST /api/telegram/miniapp/bookings] Error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
