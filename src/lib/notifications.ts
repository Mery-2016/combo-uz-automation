import { getDb } from '@/db';
import {
  notificationLogs,
  type BookingStatus,
  type ClientLanguage,
  type DeliveryStatus,
  type NotificationChannel,
  type NotificationEvent,
  type ProductInterest,
} from '@/db/schema';
import { formatDateDots, PRODUCT_LABELS, STATUS_LABELS } from './constants';
import { getMiniAppUrl } from './telegram-webapp';

interface TelegramSendOptions {
  chatId: number | string;
  text: string;
  replyMarkup?: Record<string, unknown>;
}

async function sendTelegramMessage(
  opts: TelegramSendOptions
): Promise<{ ok: boolean; error?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    return { ok: false, error: 'TELEGRAM_BOT_TOKEN is not configured' };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: opts.chatId,
        text: opts.text,
        parse_mode: 'HTML',
        reply_markup: opts.replyMarkup,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; description?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.description || `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export function buildTimeChangedMessage(params: {
  bookingId: number;
  language: ClientLanguage;
  oldDate: string;
  oldSlot: string;
  newDate: string;
  newSlot: string;
}): string {
  const oldD = formatDateDots(params.oldDate);
  const newD = formatDateDots(params.newDate);
  const oldS = params.oldSlot.replace('-', '–');
  const newS = params.newSlot.replace('-', '–');

  if (params.language === 'uz') {
    return [
      `<b>COMBO.UZ | Ariza #${params.bookingId}</b>`,
      `Mutaxassis tashrif vaqti o'zgartirildi.`,
      `Avvalgi: ${oldD}, ${oldS}`,
      `Yangi: <b>${newD}, ${newS}</b>`,
      `Agar yangi vaqt mos kelmasa, quyidagi tugmani bosing yoki shu chatga yozing.`,
    ].join('\n');
  }

  return [
    `<b>COMBO.UZ | Заявка #${params.bookingId}</b>`,
    `Время выезда специалиста изменено.`,
    `Было: ${oldD}, ${oldS}`,
    `Стало: <b>${newD}, ${newS}</b>`,
    `Если новое время не подходит, нажмите кнопку ниже или ответьте в этот чат.`,
  ].join('\n');
}

export function buildStatusChangedMessage(params: {
  bookingId: number;
  language: ClientLanguage;
  newStatus: BookingStatus;
  visitDate: string;
  timeSlot: string;
}): string {
  const statusLabel = STATUS_LABELS[params.newStatus][params.language];
  const d = formatDateDots(params.visitDate);
  const s = params.timeSlot.replace('-', '–');

  if (params.language === 'uz') {
    return [
      `<b>COMBO.UZ | Ariza #${params.bookingId}</b>`,
      `Buyurtma holati yangilandi: <b>${statusLabel}</b>`,
      `Tashrif sanasi: ${d}, ${s}`,
    ].join('\n');
  }

  return [
    `<b>COMBO.UZ | Заявка #${params.bookingId}</b>`,
    `Статус заказа обновлен: <b>${statusLabel}</b>`,
    `Дата выезда: ${d}, ${s}`,
  ].join('\n');
}

export function buildBookingCreatedClientMessage(params: {
  bookingId: number;
  language: ClientLanguage;
  visitDate: string;
  timeSlot: string;
  address: string;
  productInterest: ProductInterest;
  specialistName?: string | null;
}): string {
  const d = formatDateDots(params.visitDate);
  const s = params.timeSlot.replace('-', '–');
  const product =
    PRODUCT_LABELS[params.productInterest]?.[params.language] || params.productInterest;

  if (params.language === 'uz') {
    return [
      `<b>COMBO.UZ | Ariza #${params.bookingId} qabul qilindi</b>`,
      `Sana va vaqt: <b>${d}, ${s}</b>`,
      params.specialistName ? `Mutaxassis: <b>${params.specialistName}</b>` : null,
      `Tizim: ${product}`,
      `Manzil: ${params.address}`,
      `Biz sizga tashrifdan 2 soat oldin eslatma yuboramiz.`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `<b>COMBO.UZ | Заявка #${params.bookingId} принята</b>`,
    `Дата и время: <b>${d}, ${s}</b>`,
    params.specialistName ? `Специалист: <b>${params.specialistName}</b>` : null,
    `Система: ${product}`,
    `Адрес: ${params.address}`,
    `Мы напомним о визите за 2 часа до приезда мастера.`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildInfoChangedMessage(params: {
  bookingId: number;
  language: ClientLanguage;
  visitDate: string;
  timeSlot: string;
  address: string;
}): string {
  const d = formatDateDots(params.visitDate);
  const s = params.timeSlot.replace('-', '–');

  if (params.language === 'uz') {
    return [
      `<b>COMBO.UZ | Ariza #${params.bookingId}</b>`,
      `Buyurtma ma'lumotlari yangilandi.`,
      `Sana: ${d}, ${s}`,
      `Manzil: ${params.address}`,
    ].join('\n');
  }

  return [
    `<b>COMBO.UZ | Заявка #${params.bookingId}</b>`,
    `Данные заявки обновлены.`,
    `Дата: ${d}, ${s}`,
    `Адрес: ${params.address}`,
  ].join('\n');
}

async function recordNotificationLog(params: {
  bookingId: number;
  clientId: string;
  channel: NotificationChannel;
  eventType: NotificationEvent;
  payloadText: string;
  deliveryStatus: DeliveryStatus;
  errorMessage?: string | null;
}) {
  const db = await getDb();
  const [row] = await db
    .insert(notificationLogs)
    .values({
      bookingId: params.bookingId,
      clientId: params.clientId,
      channel: params.channel,
      eventType: params.eventType,
      payloadText: params.payloadText,
      deliveryStatus: params.deliveryStatus,
      errorMessage: params.errorMessage ?? null,
    })
    .returning();
  return row;
}

export async function notifyClient(params: {
  bookingId: number;
  clientId: string;
  telegramId: number | null;
  language: ClientLanguage;
  eventType: NotificationEvent;
  text: string;
  includeRescheduleButtons?: boolean;
}) {
  if (!params.telegramId) {
    return recordNotificationLog({
      bookingId: params.bookingId,
      clientId: params.clientId,
      channel: 'telegram_client',
      eventType: params.eventType,
      payloadText: params.text,
      deliveryStatus: 'SKIPPED_NO_TG',
      errorMessage: 'Client has no linked telegram_id',
    });
  }

  const replyMarkup = params.includeRescheduleButtons
    ? {
        inline_keyboard: [
          [
            {
              text: params.language === 'uz' ? 'Vaqtni tasdiqlash' : 'Подтвердить время',
              callback_data: `confirm_booking:${params.bookingId}`,
            },
            {
              text: params.language === 'uz' ? "Boshqa vaqtga ko'chirish" : 'Перенести время',
              callback_data: `reschedule_req:${params.bookingId}`,
            },
          ],
          [
            {
              text:
                params.language === 'uz'
                  ? 'Mini Appda «Mening arizalarim»'
                  : 'Открыть заявку в Mini App',
              web_app: { url: getMiniAppUrl('bookings') },
            },
          ],
        ],
      }
    : {
        inline_keyboard: [
          [
            {
              text:
                params.language === 'uz'
                  ? 'Mini Appda «Mening arizalarim»'
                  : 'Открыть заявку в Mini App',
              web_app: { url: getMiniAppUrl('bookings') },
            },
          ],
        ],
      };

  const result = await sendTelegramMessage({
    chatId: params.telegramId,
    text: params.text,
    replyMarkup,
  });

  return recordNotificationLog({
    bookingId: params.bookingId,
    clientId: params.clientId,
    channel: 'telegram_client',
    eventType: params.eventType,
    payloadText: params.text,
    deliveryStatus: result.ok ? 'SENT' : 'FAILED',
    errorMessage: result.error ?? null,
  });
}

export async function notifyAdminNewBooking(params: {
  bookingId: number;
  clientId: string;
  clientName: string;
  phone: string;
  district: string;
  address: string;
  visitDate: string;
  timeSlot: string;
  productInterest: ProductInterest;
  specialistName?: string | null;
  source: string;
  note?: string | null;
}) {
  const adminChatId = process.env.ADMIN_TELEGRAM_CHAT_ID;
  const text = [
    `<b>COMBO.UZ | Новая заявка #${params.bookingId}</b> (${params.source})`,
    `Дата: <b>${formatDateDots(params.visitDate)}, ${params.timeSlot.replace('-', '–')}</b>`,
    params.specialistName ? `Специалист: ${params.specialistName}` : null,
    `Клиент: ${params.clientName} (${params.phone})`,
    `Район: ${params.district}`,
    `Адрес: ${params.address}`,
    `Система: ${PRODUCT_LABELS[params.productInterest].ru}`,
    params.note ? `Комментарий: ${params.note}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  if (!adminChatId) {
    return recordNotificationLog({
      bookingId: params.bookingId,
      clientId: params.clientId,
      channel: 'telegram_admin',
      eventType: 'CREATED',
      payloadText: text,
      deliveryStatus: 'SKIPPED_NO_TG',
      errorMessage: 'ADMIN_TELEGRAM_CHAT_ID is not configured',
    });
  }

  const result = await sendTelegramMessage({ chatId: adminChatId, text });
  return recordNotificationLog({
    bookingId: params.bookingId,
    clientId: params.clientId,
    channel: 'telegram_admin',
    eventType: 'CREATED',
    payloadText: text,
    deliveryStatus: result.ok ? 'SENT' : 'FAILED',
    errorMessage: result.error ?? null,
  });
}

export async function notifyAdminAlert(params: {
  bookingId: number;
  clientId: string;
  eventType: NotificationEvent;
  text: string;
}) {
  const adminChatId = process.env.ADMIN_TELEGRAM_CHAT_ID;
  if (!adminChatId) {
    return recordNotificationLog({
      bookingId: params.bookingId,
      clientId: params.clientId,
      channel: 'telegram_admin',
      eventType: params.eventType,
      payloadText: params.text,
      deliveryStatus: 'SKIPPED_NO_TG',
      errorMessage: 'ADMIN_TELEGRAM_CHAT_ID is not configured',
    });
  }

  const result = await sendTelegramMessage({ chatId: adminChatId, text: params.text });
  return recordNotificationLog({
    bookingId: params.bookingId,
    clientId: params.clientId,
    channel: 'telegram_admin',
    eventType: params.eventType,
    payloadText: params.text,
    deliveryStatus: result.ok ? 'SENT' : 'FAILED',
    errorMessage: result.error ?? null,
  });
}
