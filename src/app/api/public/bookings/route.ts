import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { CLIENT_LANGUAGES, type ProductInterest, specialists } from '@/db/schema';
import { normalizeUzPhone, TASHKENT_DISTRICTS } from '@/lib/constants';
import {
  buildBookingCreatedClientMessage,
  notifyAdminNewBooking,
  notifyClient,
} from '@/lib/notifications';
import { createBookingAtomic, SlotUnavailableError } from '@/lib/slots';

const createPublicBookingSchema = z.object({
  fullName: z.string().trim().min(2, 'Введите имя').max(120),
  phone: z.string().trim().min(9, 'Введите номер телефона').max(30),
  language: z.enum(CLIENT_LANGUAGES).optional().default('ru'),
  district: z.enum(TASHKENT_DISTRICTS),
  address: z.string().trim().min(4, 'Введите адрес в Ташкенте').max(300),
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Неверный формат даты'),
  timeSlot: z.string().regex(/^\d{2}:\d{2}-\d{2}:\d{2}$/, 'Неверный формат слота'),
  productInterest: z.string().trim().min(1).max(32),
  specialistId: z.coerce.number().int().positive().nullable().optional(),
  clientNote: z.string().trim().max(500).optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const parsed = createPublicBookingSchema.safeParse(body);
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

    let specialistName: string | null = null;
    if (parsed.data.specialistId) {
      const db = await getDb();
      const [spec] = await db
        .select({ fullName: specialists.fullName })
        .from(specialists)
        .where(eq(specialists.id, parsed.data.specialistId))
        .limit(1);
      specialistName = spec?.fullName ?? null;
    }

    const { booking, client } = await createBookingAtomic({
      ...parsed.data,
      productInterest: parsed.data.productInterest as ProductInterest,
      phone: normalizedPhone,
      source: 'landing',
      specialistId: parsed.data.specialistId ?? null,
    });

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
        specialistName,
        source: 'landing',
        note: booking.clientNote,
      }),
      client.telegramId
        ? notifyClient({
            bookingId: booking.id,
            clientId: client.id,
            telegramId: client.telegramId,
            language: client.language,
            eventType: 'CREATED',
            text: buildBookingCreatedClientMessage({
              bookingId: booking.id,
              language: client.language,
              visitDate: booking.visitDate,
              timeSlot: booking.timeSlot,
              address: booking.address,
              productInterest: booking.productInterest,
              specialistName,
            }),
          })
        : Promise.resolve(),
    ]);

    const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'bazaklientov_bot';
    const telegramDeeplink = `https://t.me/${botUsername}?start=booking_${booking.id}`;

    return NextResponse.json(
      {
        bookingId: booking.id,
        visitDate: booking.visitDate,
        timeSlot: booking.timeSlot,
        specialistId: booking.specialistId,
        specialistName,
        status: booking.status,
        telegramDeeplink,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof SlotUnavailableError) {
      return NextResponse.json(
        { error: 'Выбранный слот или специалист уже занят. Пожалуйста, выберите другое время.' },
        { status: 409 }
      );
    }
    console.error('[POST /api/public/bookings] Error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
