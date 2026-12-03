import type { Context, SessionFlavor } from 'grammy';
import { InlineKeyboard, Keyboard } from 'grammy';
import { and, asc, desc, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  bookings,
  clients,
  PRODUCT_INTERESTS,
  specialists,
  type ClientLanguage,
  type ProductInterest,
} from '@/db/schema';
import {
  addDaysToDateStr,
  DISTRICT_LABELS,
  formatDateDots,
  formatDateShort,
  getTashkentNow,
  normalizeUzPhone,
  PRODUCT_LABELS,
  STATUS_LABELS,
  TASHKENT_DISTRICTS,
} from '@/lib/constants';
import {
  buildBookingCreatedClientMessage,
  notifyAdminAlert,
  notifyAdminNewBooking,
} from '@/lib/notifications';
import { createBookingAtomic, getSlotsForDate, SlotUnavailableError } from '@/lib/slots';
import { getMiniAppUrl } from '@/lib/telegram-webapp';
import { getBotTexts } from '../i18n';

export type BookingStep =
  | 'idle'
  | 'specialist'
  | 'date'
  | 'slot'
  | 'product'
  | 'phone'
  | 'district'
  | 'address'
  | 'confirm';

export interface BotSessionData {
  language: ClientLanguage;
  step: BookingStep;
  draft: {
    specialistId?: number | null;
    specialistName?: string | null;
    visitDate?: string;
    timeSlot?: string;
    productInterest?: ProductInterest;
    phone?: string;
    fullName?: string;
    district?: (typeof TASHKENT_DISTRICTS)[number];
    address?: string;
    geoLat?: string;
    geoLng?: string;
  };
}

export type BotContext = Context & SessionFlavor<BotSessionData>;

export function initialSession(): BotSessionData {
  return {
    language: 'ru',
    step: 'idle',
    draft: {},
  };
}

export function buildMainMenuKeyboard(lang: ClientLanguage): Keyboard {
  const t = getBotTexts(lang);
  return new Keyboard()
    .webApp(t.btnMiniApp, getMiniAppUrl())
    .row()
    .text(t.btnBook)
    .text(t.btnMyBookings)
    .row()
    .text(t.btnChangeLang)
    .resized();
}

export function buildLanguageKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text('Русский', 'set_lang:ru')
    .text("O'zbekcha", 'set_lang:uz');
}

export async function getClientLanguage(ctx: BotContext): Promise<ClientLanguage> {
  if (ctx.from?.id) {
    const db = await getDb();
    const existing = await db
      .select({ language: clients.language })
      .from(clients)
      .where(eq(clients.telegramId, ctx.from.id))
      .limit(1);
    if (existing[0]) {
      ctx.session.language = existing[0].language;
      return existing[0].language;
    }
  }
  return ctx.session.language || 'ru';
}

export async function sendSpecialistSelection(ctx: BotContext) {
  const lang = await getClientLanguage(ctx);
  const t = getBotTexts(lang);
  ctx.session.step = 'specialist';
  ctx.session.draft = {};

  const db = await getDb();
  const activeSpecs = await db
    .select()
    .from(specialists)
    .where(eq(specialists.isActive, true))
    .orderBy(asc(specialists.id));

  if (activeSpecs.length === 0) {
    await sendDateSelection(ctx);
    return;
  }

  const kb = new InlineKeyboard();
  for (const spec of activeSpecs) {
    const role = lang === 'uz' ? spec.roleTitleUz : spec.roleTitleRu;
    kb.text(`${spec.fullName} (${role})`, `book_spec:${spec.id}`).row();
  }
  kb.text(t.anySpecialist, 'book_spec:any').row();
  kb.text(t.btnCancelFlow, 'book_cancel');

  await ctx.reply(t.stepSpecialist, { parse_mode: 'HTML', reply_markup: kb });
}

export async function sendDateSelection(ctx: BotContext) {
  const lang = await getClientLanguage(ctx);
  const t = getBotTexts(lang);
  ctx.session.step = 'date';
  const prevSpecId = ctx.session.draft.specialistId ?? null;
  const prevSpecName = ctx.session.draft.specialistName ?? null;
  ctx.session.draft = { specialistId: prevSpecId, specialistName: prevSpecName };

  const { dateStr: today } = getTashkentNow();
  const kb = new InlineKeyboard();
  let added = 0;

  for (let offset = 0; offset < 12; offset++) {
    const d = addDaysToDateStr(today, offset);
    const dayInfo = await getSlotsForDate(d, prevSpecId);
    const openCount = dayInfo.slots.filter((s) => s.isAvailable).length;
    if (dayInfo.isDayClosed || openCount === 0) continue;

    kb.text(`${formatDateShort(d, lang)} · ${openCount}`, `book_date:${d}`);
    added++;
    if (added % 2 === 0) kb.row();
    if (added >= 8) break;
  }

  if (added === 0) {
    ctx.session.step = 'idle';
    await ctx.reply(t.noDatesAvailable, { reply_markup: buildMainMenuKeyboard(lang) });
    return;
  }

  kb.row().text(t.btnCancelFlow, 'book_cancel');
  await ctx.reply(t.stepDate, { parse_mode: 'HTML', reply_markup: kb });
}

export async function sendSlotSelection(ctx: BotContext, dateStr: string) {
  const lang = await getClientLanguage(ctx);
  const t = getBotTexts(lang);
  const dayInfo = await getSlotsForDate(dateStr, ctx.session.draft.specialistId ?? null);
  const openSlots = dayInfo.slots.filter((s) => s.isAvailable);

  if (dayInfo.isDayClosed || openSlots.length === 0) {
    await ctx.reply(t.noSlotsForDay);
    await sendDateSelection(ctx);
    return;
  }

  ctx.session.step = 'slot';
  ctx.session.draft.visitDate = dateStr;

  const kb = new InlineKeyboard();
  openSlots.forEach((slot, idx) => {
    kb.text(slot.timeSlot.replace('-', '–'), `book_slot:${slot.timeSlot}`);
    if ((idx + 1) % 2 === 0) kb.row();
  });
  kb.row().text(t.btnCancelFlow, 'book_cancel');

  await ctx.reply(t.stepSlot(formatDateShort(dateStr, lang)), {
    parse_mode: 'HTML',
    reply_markup: kb,
  });
}

export async function sendProductSelection(ctx: BotContext) {
  const lang = await getClientLanguage(ctx);
  const t = getBotTexts(lang);
  ctx.session.step = 'product';

  const kb = new InlineKeyboard();
  PRODUCT_INTERESTS.forEach((p, idx) => {
    kb.text(PRODUCT_LABELS[p][lang], `book_product:${p}`);
    if ((idx + 1) % 2 === 0) kb.row();
  });
  kb.row().text(t.btnCancelFlow, 'book_cancel');

  await ctx.reply(t.stepProduct, { parse_mode: 'HTML', reply_markup: kb });
}

export async function sendPhonePrompt(ctx: BotContext) {
  const lang = await getClientLanguage(ctx);
  const t = getBotTexts(lang);
  ctx.session.step = 'phone';

  const kb = new Keyboard()
    .requestContact(t.btnShareContact)
    .row()
    .text(t.btnCancelFlow)
    .resized()
    .oneTime();

  await ctx.reply(t.stepPhone, { parse_mode: 'HTML', reply_markup: kb });
}

export async function sendDistrictSelection(ctx: BotContext) {
  const lang = await getClientLanguage(ctx);
  const t = getBotTexts(lang);
  ctx.session.step = 'district';

  const kb = new InlineKeyboard();
  TASHKENT_DISTRICTS.forEach((d, idx) => {
    kb.text(DISTRICT_LABELS[d][lang], `book_district:${d}`);
    if ((idx + 1) % 2 === 0) kb.row();
  });
  kb.row().text(t.btnCancelFlow, 'book_cancel');

  await ctx.reply(t.stepDistrict, { parse_mode: 'HTML', reply_markup: kb });
}

export async function sendAddressPrompt(ctx: BotContext) {
  const lang = await getClientLanguage(ctx);
  const t = getBotTexts(lang);
  ctx.session.step = 'address';

  const kb = new Keyboard().text(t.btnCancelFlow).resized().oneTime();
  await ctx.reply(t.stepAddress, { parse_mode: 'HTML', reply_markup: kb });
}

export async function sendConfirmationSummary(ctx: BotContext) {
  const lang = await getClientLanguage(ctx);
  const t = getBotTexts(lang);
  const d = ctx.session.draft;
  ctx.session.step = 'confirm';

  const lines = [
    `<b>${t.confirmTitle}</b>`,
    ``,
    `${lang === 'uz' ? 'Sana' : 'Дата'}: <b>${d.visitDate ? formatDateDots(d.visitDate) : ''}</b>`,
    `${lang === 'uz' ? 'Vaqt' : 'Время'}: <b>${d.timeSlot?.replace('-', '–') || ''}</b>`,
    `${lang === 'uz' ? 'Tizim' : 'Система'}: ${d.productInterest ? PRODUCT_LABELS[d.productInterest][lang] : ''}`,
    `${lang === 'uz' ? 'Telefon' : 'Телефон'}: <code>${d.phone || ''}</code>`,
    `${lang === 'uz' ? 'Tuman' : 'Район'}: ${d.district ? DISTRICT_LABELS[d.district][lang] : ''}`,
    `${lang === 'uz' ? 'Manzil' : 'Адрес'}: ${d.address || ''}`,
    ``,
    `<i>${t.visitFeeNotice}</i>`,
  ];

  const kb = new InlineKeyboard()
    .text(t.btnConfirmBooking, 'book_confirm')
    .row()
    .text(t.btnRestartBooking, 'book_restart')
    .text(t.btnCancelFlow, 'book_cancel');

  await ctx.reply(lines.join('\n'), { parse_mode: 'HTML', reply_markup: kb });
}

export async function finalizeBotBooking(ctx: BotContext) {
  const lang = await getClientLanguage(ctx);
  const t = getBotTexts(lang);
  const d = ctx.session.draft;

  if (!d.visitDate || !d.timeSlot || !d.productInterest || !d.phone || !d.district || !d.address) {
    await sendDateSelection(ctx);
    return;
  }

  const fallbackName =
    [ctx.from?.first_name, ctx.from?.last_name].filter(Boolean).join(' ').trim() ||
    ctx.from?.username ||
    d.phone;

  try {
    const { booking, client } = await createBookingAtomic({
      fullName: d.fullName || fallbackName,
      phone: d.phone,
      language: lang,
      district: d.district,
      address: d.address,
      visitDate: d.visitDate,
      timeSlot: d.timeSlot,
      productInterest: d.productInterest,
      specialistId: d.specialistId ?? null,
      source: 'telegram',
      telegramId: ctx.from?.id ?? null,
      telegramUsername: ctx.from?.username ?? null,
      geoLat: d.geoLat ?? null,
      geoLng: d.geoLng ?? null,
    });

    const chosenSpecName = d.specialistName ?? null;
    ctx.session.step = 'idle';
    ctx.session.draft = {};

    await ctx.reply(
      buildBookingCreatedClientMessage({
        bookingId: booking.id,
        language: lang,
        visitDate: booking.visitDate,
        timeSlot: booking.timeSlot,
        address: booking.address,
        productInterest: booking.productInterest,
        specialistName: chosenSpecName,
      }),
      { parse_mode: 'HTML', reply_markup: buildMainMenuKeyboard(lang) }
    );

    await notifyAdminNewBooking({
      bookingId: booking.id,
      clientId: client.id,
      clientName: client.fullName,
      phone: client.phone,
      district: booking.district,
      address: booking.address,
      visitDate: booking.visitDate,
      timeSlot: booking.timeSlot,
      productInterest: booking.productInterest,
      specialistName: chosenSpecName,
      source: 'telegram',
    });
  } catch (err) {
    if (err instanceof SlotUnavailableError) {
      await ctx.reply(t.slotTakenError);
      await sendDateSelection(ctx);
      return;
    }
    console.error('[Bot] finalizeBotBooking failed:', err);
    await ctx.reply('Ошибка при создании заявки. Попробуйте позже.', {
      reply_markup: buildMainMenuKeyboard(lang),
    });
  }
}

export async function showMyBookings(ctx: BotContext) {
  const lang = await getClientLanguage(ctx);
  const t = getBotTexts(lang);
  if (!ctx.from?.id) return;

  const db = await getDb();
  const [client] = await db
    .select()
    .from(clients)
    .where(eq(clients.telegramId, ctx.from.id))
    .limit(1);

  if (!client) {
    await ctx.reply(t.noBookings, { reply_markup: buildMainMenuKeyboard(lang) });
    return;
  }

  const rows = await db
    .select()
    .from(bookings)
    .where(eq(bookings.clientId, client.id))
    .orderBy(desc(bookings.createdAt))
    .limit(5);

  if (rows.length === 0) {
    await ctx.reply(t.noBookings, { reply_markup: buildMainMenuKeyboard(lang) });
    return;
  }

  await ctx.reply(t.myBookingsHeader, { parse_mode: 'HTML' });
  for (const b of rows) {
    const statusLabel = STATUS_LABELS[b.status][lang];
    const prodLabel = PRODUCT_LABELS[b.productInterest]?.[lang] || b.productInterest;
    const text = [
      `<b>#${b.id}</b> — ${statusLabel}`,
      `${formatDateDots(b.visitDate)}, ${b.timeSlot.replace('-', '–')}`,
      `${prodLabel} · ${b.address}`,
    ].join('\n');

    const isActionable = !['INSTALLED', 'CANCELED'].includes(b.status);
    const kb = new InlineKeyboard();
    if (isActionable) {
      kb.text(t.btnRequestReschedule, `reschedule_req:${b.id}`)
        .text(t.btnCancelBooking, `cancel_booking:${b.id}`)
        .row();
    }
    kb.webApp(t.btnOpenMiniAppBookings, getMiniAppUrl('bookings'));

    await ctx.reply(text, {
      parse_mode: 'HTML',
      reply_markup: kb,
    });
  }
}

export async function handleBookingTextOrContact(ctx: BotContext): Promise<boolean> {
  const lang = await getClientLanguage(ctx);
  const t = getBotTexts(lang);

  if (ctx.message?.text === t.btnCancelFlow) {
    ctx.session.step = 'idle';
    ctx.session.draft = {};
    await ctx.reply(t.flowCanceled, { reply_markup: buildMainMenuKeyboard(lang) });
    return true;
  }

  if (ctx.session.step === 'phone') {
    const rawPhone = ctx.message?.contact?.phone_number || ctx.message?.text || '';
    const normalized = normalizeUzPhone(rawPhone);
    if (!normalized) {
      await ctx.reply(t.invalidPhone, { parse_mode: 'HTML' });
      return true;
    }
    ctx.session.draft.phone = normalized;
    if (ctx.message?.contact?.first_name) {
      ctx.session.draft.fullName = [
        ctx.message.contact.first_name,
        ctx.message.contact.last_name,
      ]
        .filter(Boolean)
        .join(' ');
    }
    await sendDistrictSelection(ctx);
    return true;
  }

  if (ctx.session.step === 'address') {
    if (ctx.message?.location) {
      const { latitude, longitude } = ctx.message.location;
      ctx.session.draft.geoLat = latitude.toFixed(6);
      ctx.session.draft.geoLng = longitude.toFixed(6);
      ctx.session.draft.address = `Geo: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
      await sendConfirmationSummary(ctx);
      return true;
    }
    const text = ctx.message?.text?.trim();
    if (text && text.length >= 3) {
      ctx.session.draft.address = text;
      await sendConfirmationSummary(ctx);
      return true;
    }
    await sendAddressPrompt(ctx);
    return true;
  }

  return false;
}

export async function handleClientBookingAction(
  ctx: BotContext,
  action: 'confirm' | 'reschedule' | 'cancel',
  bookingId: number
) {
  const lang = await getClientLanguage(ctx);
  const t = getBotTexts(lang);
  if (!ctx.from?.id) return;

  const db = await getDb();
  const [row] = await db
    .select({ booking: bookings, client: clients })
    .from(bookings)
    .innerJoin(clients, eq(bookings.clientId, clients.id))
    .where(and(eq(bookings.id, bookingId), eq(clients.telegramId, ctx.from.id)))
    .limit(1);

  if (!row) {
    await ctx.answerCallbackQuery({ text: 'Booking not found' });
    return;
  }

  if (action === 'confirm') {
    await db
      .update(bookings)
      .set({ status: 'CONFIRMED', updatedAt: new Date() })
      .where(eq(bookings.id, bookingId));
    await ctx.answerCallbackQuery();
    await ctx.reply(t.visitConfirmedByClient(bookingId));
    await notifyAdminAlert({
      bookingId,
      clientId: row.client.id,
      eventType: 'STATUS_CHANGED',
      text: `Клиент подтвердил время по заявке #${bookingId} (${row.client.fullName}, ${row.client.phone}).`,
    });
    return;
  }

  if (action === 'reschedule') {
    await ctx.answerCallbackQuery();
    await ctx.reply(t.rescheduleRequested(bookingId));
    await notifyAdminAlert({
      bookingId,
      clientId: row.client.id,
      eventType: 'TIME_CHANGED',
      text: `<b>Запрос переноса</b> по заявке #${bookingId} от клиента ${row.client.fullName} (${row.client.phone}). Текущий слот: ${formatDateDots(row.booking.visitDate)}, ${row.booking.timeSlot}.`,
    });
    return;
  }

  if (action === 'cancel') {
    await db
      .update(bookings)
      .set({ status: 'CANCELED', updatedAt: new Date() })
      .where(eq(bookings.id, bookingId));
    await ctx.answerCallbackQuery();
    await ctx.reply(t.bookingCanceled(bookingId));
    await notifyAdminAlert({
      bookingId,
      clientId: row.client.id,
      eventType: 'STATUS_CHANGED',
      text: `<b>Отмена клиентом</b>: заявка #${bookingId} (${row.client.fullName}, ${row.client.phone}) отменена из Telegram.`,
    });
  }
}
