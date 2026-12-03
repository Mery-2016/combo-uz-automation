import { and, asc, eq, ne, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  bookings,
  clients,
  ordersAccounting,
  slotRules,
  specialists,
  type BookingSource,
  type ClientLanguage,
  type ProductInterest,
} from '@/db/schema';
import {
  addDaysToDateStr,
  getDayOfWeekFromDateStr,
  getTashkentNow,
  normalizeUzPhone,
} from './constants';

export interface SlotAvailability {
  timeSlot: string;
  startTime: string;
  endTime: string;
  maxBookings: number;
  bookedCount: number;
  remaining: number;
  isAvailable: boolean;
  isPast: boolean;
  isClosed: boolean;
}

export interface DaySlotsResult {
  date: string;
  dayOfWeek: number;
  isDayClosed: boolean;
  reason: string | null;
  slots: SlotAvailability[];
}

export class SlotUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SlotUnavailableError';
  }
}

const DEFAULT_DAILY_WINDOWS: ReadonlyArray<{
  startTime: string;
  endTime: string;
  maxBookings: number;
}> = [
  { startTime: '09:00', endTime: '11:00', maxBookings: 5 },
  { startTime: '11:00', endTime: '13:00', maxBookings: 5 },
  { startTime: '14:00', endTime: '16:00', maxBookings: 5 },
  { startTime: '16:00', endTime: '18:00', maxBookings: 5 },
  { startTime: '18:00', endTime: '20:00', maxBookings: 5 },
];

export async function getSlotsForDate(
  dateStr: string,
  specialistId?: number | null
): Promise<DaySlotsResult> {
  const db = await getDb();
  const dayOfWeek = getDayOfWeekFromDateStr(dateStr);
  const now = getTashkentNow();

  const [rules, activeBookings, specBookings] = await Promise.all([
    db
      .select()
      .from(slotRules)
      .where(eq(slotRules.dayOfWeek, dayOfWeek))
      .orderBy(asc(slotRules.startTime)),
    db
      .select({
        timeSlot: bookings.timeSlot,
        count: sql<number>`count(*)::int`,
      })
      .from(bookings)
      .where(and(eq(bookings.visitDate, dateStr), ne(bookings.status, 'CANCELED')))
      .groupBy(bookings.timeSlot),
    specialistId
      ? db
          .select({
            timeSlot: bookings.timeSlot,
            count: sql<number>`count(*)::int`,
          })
          .from(bookings)
          .where(
            and(
              eq(bookings.visitDate, dateStr),
              eq(bookings.specialistId, specialistId),
              ne(bookings.status, 'CANCELED')
            )
          )
          .groupBy(bookings.timeSlot)
      : Promise.resolve([]),
  ]);

  const windows =
    rules.length > 0
      ? rules.map((r) => ({
          startTime: r.startTime,
          endTime: r.endTime,
          maxBookings: Math.max(1, r.maxBookings || 5),
        }))
      : DEFAULT_DAILY_WINDOWS;

  const bookedMap = new Map<string, number>();
  for (const row of activeBookings) {
    bookedMap.set(row.timeSlot, Number(row.count));
  }

  const specBookedMap = new Map<string, number>();
  for (const row of specBookings) {
    specBookedMap.set(row.timeSlot, Number(row.count));
  }

  const isDateInPast = dateStr < now.dateStr;

  const slots: SlotAvailability[] = windows.map((rule) => {
    const timeSlot = `${rule.startTime}-${rule.endTime}`;
    const bookedCount = bookedMap.get(timeSlot) ?? 0;
    const specBookedCount = specBookedMap.get(timeSlot) ?? 0;

    // All days (including Sundays) and all time intervals remain open for booking
    const remaining = specialistId
      ? specBookedCount > 0 || isDateInPast
        ? 0
        : 1
      : isDateInPast
        ? 0
        : Math.max(1, rule.maxBookings - bookedCount);
    const isAvailable = !isDateInPast && remaining > 0;

    return {
      timeSlot,
      startTime: rule.startTime,
      endTime: rule.endTime,
      maxBookings: rule.maxBookings,
      bookedCount,
      remaining,
      isAvailable,
      isPast: isDateInPast,
      isClosed: false,
    };
  });

  return {
    date: dateStr,
    dayOfWeek,
    isDayClosed: false,
    reason: null,
    slots,
  };
}

export async function getNearestAvailableSlot(
  daysAhead = 14,
  specialistId?: number | null
): Promise<{ date: string; timeSlot: string } | null> {
  const { dateStr: today } = getTashkentNow();
  for (let offset = 0; offset < daysAhead; offset++) {
    const candidateDate = addDaysToDateStr(today, offset);
    const dayData = await getSlotsForDate(candidateDate, specialistId);
    if (dayData.isDayClosed) continue;
    const open = dayData.slots.find((s) => s.isAvailable);
    if (open) {
      return { date: candidateDate, timeSlot: open.timeSlot };
    }
  }
  return null;
}

export interface CreateBookingInput {
  fullName: string;
  phone: string;
  language?: ClientLanguage;
  district: string;
  address: string;
  visitDate: string;
  timeSlot: string;
  productInterest: ProductInterest;
  specialistId?: number | null;
  clientNote?: string | null;
  adminNote?: string | null;
  source: BookingSource;
  telegramId?: number | null;
  telegramUsername?: string | null;
  geoLat?: string | null;
  geoLng?: string | null;
  skipAvailabilityCheck?: boolean;
}

export async function createBookingAtomic(input: CreateBookingInput) {
  const normalizedPhone = normalizeUzPhone(input.phone);
  if (!normalizedPhone) {
    throw new Error('Invalid Uzbekistan phone number format (+998XXXXXXXXX)');
  }

  const db = await getDb();
  const [startTime, endTime] = input.timeSlot.split('-');
  if (!startTime || !endTime) {
    throw new SlotUnavailableError('Invalid time slot format');
  }

  return db.transaction(async (tx) => {
    // Advisory transaction lock on date+slot hash to prevent concurrent double-booking
    const lockKey = `${input.visitDate}:${input.timeSlot}`;
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`);

    if (!input.skipAvailabilityCheck) {
      const now = getTashkentNow();
      if (input.visitDate < now.dateStr) {
        throw new SlotUnavailableError('Cannot book a date in the past');
      }

      if (input.specialistId) {
        const [spec] = await tx
          .select({ id: specialists.id, isActive: specialists.isActive })
          .from(specialists)
          .where(eq(specialists.id, input.specialistId))
          .limit(1);
        if (!spec || !spec.isActive) {
          throw new SlotUnavailableError('Selected specialist is unavailable');
        }

        const [specBooked] = await tx
          .select({ count: sql<number>`count(*)::int` })
          .from(bookings)
          .where(
            and(
              eq(bookings.visitDate, input.visitDate),
              eq(bookings.timeSlot, input.timeSlot),
              eq(bookings.specialistId, input.specialistId),
              ne(bookings.status, 'CANCELED')
            )
          );
        if (Number(specBooked?.count ?? 0) > 0) {
          throw new SlotUnavailableError('Selected specialist is already booked for this slot');
        }
      }
    }

    // Upsert client by normalized phone (or telegramId if phone changed)
    const existingByPhone = await tx
      .select()
      .from(clients)
      .where(eq(clients.phone, normalizedPhone))
      .limit(1);

    let client = existingByPhone[0];

    if (!client) {
      const [inserted] = await tx
        .insert(clients)
        .values({
          fullName: input.fullName.trim(),
          phone: normalizedPhone,
          language: input.language || 'ru',
          defaultDistrict: input.district,
          defaultAddress: input.address,
          telegramId: input.telegramId ?? null,
          telegramUsername: input.telegramUsername ?? null,
        })
        .returning();
      client = inserted;
    } else {
      const [updated] = await tx
        .update(clients)
        .set({
          fullName: input.fullName.trim() || client.fullName,
          language: input.language || client.language,
          defaultDistrict: input.district || client.defaultDistrict,
          defaultAddress: input.address || client.defaultAddress,
          telegramId: input.telegramId ?? client.telegramId,
          telegramUsername: input.telegramUsername ?? client.telegramUsername,
        })
        .where(eq(clients.id, client.id))
        .returning();
      client = updated;
    }

    const [booking] = await tx
      .insert(bookings)
      .values({
        clientId: client.id,
        specialistId: input.specialistId ?? null,
        source: input.source,
        visitDate: input.visitDate,
        timeSlot: input.timeSlot,
        district: input.district,
        address: input.address,
        geoLat: input.geoLat ?? null,
        geoLng: input.geoLng ?? null,
        productInterest: input.productInterest,
        status: 'NEW',
        clientNote: input.clientNote ?? null,
        adminNote: input.adminNote ?? null,
      })
      .returning();

    await tx.insert(ordersAccounting).values({
      bookingId: booking.id,
      windowsCount: 0,
      totalAreaSqm: '0',
      totalAmountUzs: 0,
      prepaymentUzs: 0,
      materialCostUzs: 0,
      paymentMethod: 'cash',
      paymentStatus: 'unpaid',
    });

    return { booking, client };
  });
}
