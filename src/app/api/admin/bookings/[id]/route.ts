import { desc, eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import {
  bookings,
  BOOKING_STATUSES,
  clients,
  MOUNT_TYPES,
  notificationLogs,
  ordersAccounting,
  PRODUCT_INTERESTS,
  specialists,
  type NotificationEvent,
} from '@/db/schema';
import { canAccessFinance, requireRoleFromRequest } from '@/lib/rbac-server';
import {
  buildInfoChangedMessage,
  buildStatusChangedMessage,
  buildTimeChangedMessage,
  notifyClient,
} from '@/lib/notifications';

const patchBookingSchema = z.object({
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  timeSlot: z.string().regex(/^\d{2}:\d{2}-\d{2}:\d{2}$/).optional(),
  status: z.enum(BOOKING_STATUSES).optional(),
  district: z.string().trim().min(2).max(80).optional(),
  address: z.string().trim().min(3).max(300).optional(),
  productInterest: z.enum(PRODUCT_INTERESTS).optional(),
  specialistId: z.coerce.number().int().positive().nullable().optional(),
  mountType: z.enum(MOUNT_TYPES).nullable().optional(),
  clientNote: z.string().max(1000).nullable().optional(),
  adminNote: z.string().max(1000).nullable().optional(),
  notifyClient: z.boolean().optional().default(false),
  customNotificationText: z.string().trim().max(1500).optional(),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRoleFromRequest(req, ['owner', 'manager', 'client']);
  if (auth.errorResponse) return auth.errorResponse;
  const session = auth.session;

  const { id } = await context.params;
  const bookingId = Number(id);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    return NextResponse.json({ error: 'Invalid booking id' }, { status: 400 });
  }

  const db = await getDb();
  const [row] = await db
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
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!row) {
    return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
  }

  const logs = await db
    .select()
    .from(notificationLogs)
    .where(eq(notificationLogs.bookingId, bookingId))
    .orderBy(desc(notificationLogs.sentAt))
    .limit(30);

  return NextResponse.json({
    ...row,
    accounting: canAccessFinance(session.role) ? row.accounting : null,
    logs,
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRoleFromRequest(req, ['owner', 'manager']);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const bookingId = Number(id);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    return NextResponse.json({ error: 'Invalid booking id' }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const db = await getDb();
  const [existing] = await db
    .select({ booking: bookings, client: clients })
    .from(bookings)
    .innerJoin(clients, eq(bookings.clientId, clients.id))
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
  }

  const prev = existing.booking;
  const input = parsed.data;

  const nextVisitDate = input.visitDate ?? prev.visitDate;
  const nextTimeSlot = input.timeSlot ?? prev.timeSlot;
  const nextStatus = input.status ?? prev.status;
  const nextAddress = input.address ?? prev.address;
  const nextDistrict = input.district ?? prev.district;

  const timeChanged = nextVisitDate !== prev.visitDate || nextTimeSlot !== prev.timeSlot;
  const statusChanged = nextStatus !== prev.status;
  const infoChanged = nextAddress !== prev.address || nextDistrict !== prev.district;

  const [updated] = await db
    .update(bookings)
    .set({
      visitDate: nextVisitDate,
      timeSlot: nextTimeSlot,
      status: nextStatus,
      district: nextDistrict,
      address: nextAddress,
      productInterest: input.productInterest ?? prev.productInterest,
      specialistId: input.specialistId !== undefined ? input.specialistId : prev.specialistId,
      mountType: input.mountType !== undefined ? input.mountType : prev.mountType,
      clientNote: input.clientNote !== undefined ? input.clientNote : prev.clientNote,
      adminNote: input.adminNote !== undefined ? input.adminNote : prev.adminNote,
      updatedAt: new Date(),
    })
    .where(eq(bookings.id, bookingId))
    .returning();

  let notificationResult = null;
  if (input.notifyClient) {
    let eventType: NotificationEvent = 'INFO_CHANGED';
    let text = input.customNotificationText?.trim();

    if (timeChanged) {
      eventType = 'TIME_CHANGED';
      if (!text) {
        text = buildTimeChangedMessage({
          bookingId,
          language: existing.client.language,
          oldDate: prev.visitDate,
          oldSlot: prev.timeSlot,
          newDate: nextVisitDate,
          newSlot: nextTimeSlot,
        });
      }
    } else if (statusChanged) {
      eventType = 'STATUS_CHANGED';
      if (!text) {
        text = buildStatusChangedMessage({
          bookingId,
          language: existing.client.language,
          newStatus: nextStatus,
          visitDate: nextVisitDate,
          timeSlot: nextTimeSlot,
        });
      }
    } else if (infoChanged || text) {
      eventType = text ? 'CUSTOM_MESSAGE' : 'INFO_CHANGED';
      if (!text) {
        text = buildInfoChangedMessage({
          bookingId,
          language: existing.client.language,
          visitDate: nextVisitDate,
          timeSlot: nextTimeSlot,
          address: nextAddress,
        });
      }
    }

    if (text) {
      notificationResult = await notifyClient({
        bookingId,
        clientId: existing.client.id,
        telegramId: existing.client.telegramId,
        language: existing.client.language,
        eventType,
        text,
        includeRescheduleButtons: timeChanged,
      });
    }
  }

  return NextResponse.json({
    booking: updated,
    notification: notificationResult,
  });
}
