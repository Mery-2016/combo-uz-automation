import { Bot, session } from 'grammy';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { bookings, clients, specialists, type ClientLanguage, type ProductInterest } from '@/db/schema';
import { formatDateDots, TASHKENT_DISTRICTS } from '@/lib/constants';
import {
  buildLanguageKeyboard,
  buildMainMenuKeyboard,
  finalizeBotBooking,
  getClientLanguage,
  handleBookingTextOrContact,
  handleClientBookingAction,
  initialSession,
  sendAddressPrompt,
  sendDateSelection,
  sendPhonePrompt,
  sendProductSelection,
  sendSlotSelection,
  sendSpecialistSelection,
  showMyBookings,
  type BotContext,
  type BotSessionData,
} from './flows/booking';
import { BOT_TEXTS, getBotTexts } from './i18n';

let cachedBot: Bot<BotContext> | null = null;

export function getBot(): Bot<BotContext> {
  if (cachedBot) return cachedBot;

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    throw new Error('TELEGRAM_BOT_TOKEN is required to initialize Telegram bot');
  }

  const bot = new Bot<BotContext>(token);

  bot.use(
    session<BotSessionData, BotContext>({
      initial: initialSession,
    })
  );

  // /start command (also handles deeplink ?start=booking_1001)
  bot.command('start', async (ctx) => {
    const payload = ctx.match?.trim();
    const db = await getDb();

    if (payload && payload.startsWith('booking_') && ctx.from?.id) {
      const bookingId = Number(payload.replace('booking_', ''));
      if (Number.isInteger(bookingId) && bookingId > 0) {
        const [row] = await db
          .select({ booking: bookings, client: clients })
          .from(bookings)
          .innerJoin(clients, eq(bookings.clientId, clients.id))
          .where(eq(bookings.id, bookingId))
          .limit(1);

        if (row) {
          await db
            .update(clients)
            .set({
              telegramId: ctx.from.id,
              telegramUsername: ctx.from.username ?? row.client.telegramUsername,
            })
            .where(eq(clients.id, row.client.id));

          const lang = row.client.language;
          ctx.session.language = lang;
          const t = getBotTexts(lang);
          await ctx.reply(
            t.linkedBooking(
              row.booking.id,
              formatDateDots(row.booking.visitDate),
              row.booking.timeSlot.replace('-', '–')
            ),
            {
              parse_mode: 'HTML',
              reply_markup: buildMainMenuKeyboard(lang),
            }
          );
          return;
        }
      }

      const lang = await getClientLanguage(ctx);
      await ctx.reply(getBotTexts(lang).linkedBookingNotFound, {
        reply_markup: buildMainMenuKeyboard(lang),
      });
      return;
    }

    await ctx.reply(BOT_TEXTS.ru.welcomeChooseLang, {
      parse_mode: 'HTML',
      reply_markup: buildLanguageKeyboard(),
    });
  });

  // Helper command to discover ADMIN_TELEGRAM_CHAT_ID
  bot.command('myid', async (ctx) => {
    if (!ctx.chat) return;
    await ctx.reply(`Chat ID: <code>${ctx.chat.id}</code>`, { parse_mode: 'HTML' });
  });

  // Language selection callback
  bot.callbackQuery(/^set_lang:(ru|uz)$/, async (ctx) => {
    const lang = ctx.match[1] as ClientLanguage;
    ctx.session.language = lang;

    if (ctx.from?.id) {
      const db = await getDb();
      await db
        .update(clients)
        .set({ language: lang, telegramUsername: ctx.from.username ?? undefined })
        .where(eq(clients.telegramId, ctx.from.id));
    }

    const t = getBotTexts(lang);
    await ctx.answerCallbackQuery();
    await ctx.reply(`${t.langSaved}\n${t.mainMenuTitle}`, {
      reply_markup: buildMainMenuKeyboard(lang),
    });
  });

  // Booking flow callbacks
  bot.callbackQuery('book_cancel', async (ctx) => {
    const lang = await getClientLanguage(ctx);
    ctx.session.step = 'idle';
    ctx.session.draft = {};
    await ctx.answerCallbackQuery();
    await ctx.reply(getBotTexts(lang).flowCanceled, {
      reply_markup: buildMainMenuKeyboard(lang),
    });
  });

  bot.callbackQuery('book_restart', async (ctx) => {
    await ctx.answerCallbackQuery();
    await sendSpecialistSelection(ctx);
  });

  bot.callbackQuery(/^book_spec:(any|\d+)$/, async (ctx) => {
    const val = ctx.match[1];
    if (val === 'any') {
      ctx.session.draft.specialistId = null;
      ctx.session.draft.specialistName = null;
    } else {
      const specId = Number(val);
      const db = await getDb();
      const [spec] = await db
        .select({ id: specialists.id, fullName: specialists.fullName })
        .from(specialists)
        .where(eq(specialists.id, specId))
        .limit(1);
      ctx.session.draft.specialistId = spec?.id ?? null;
      ctx.session.draft.specialistName = spec?.fullName ?? null;
    }
    await ctx.answerCallbackQuery();
    await sendDateSelection(ctx);
  });

  bot.callbackQuery(/^book_date:(\d{4}-\d{2}-\d{2})$/, async (ctx) => {
    await ctx.answerCallbackQuery();
    await sendSlotSelection(ctx, ctx.match[1]);
  });

  bot.callbackQuery(/^book_slot:(\d{2}:\d{2}-\d{2}:\d{2})$/, async (ctx) => {
    ctx.session.draft.timeSlot = ctx.match[1];
    await ctx.answerCallbackQuery();
    await sendProductSelection(ctx);
  });

  bot.callbackQuery(/^book_product:([a-z_]+)$/, async (ctx) => {
    ctx.session.draft.productInterest = ctx.match[1] as ProductInterest;
    await ctx.answerCallbackQuery();
    await sendPhonePrompt(ctx);
  });

  bot.callbackQuery(/^book_district:(.+)$/, async (ctx) => {
    const district = ctx.match[1] as (typeof TASHKENT_DISTRICTS)[number];
    if (TASHKENT_DISTRICTS.includes(district)) {
      ctx.session.draft.district = district;
    }
    await ctx.answerCallbackQuery();
    await sendAddressPrompt(ctx);
  });

  bot.callbackQuery('book_confirm', async (ctx) => {
    await ctx.answerCallbackQuery();
    await finalizeBotBooking(ctx);
  });

  // Client notification actions
  bot.callbackQuery(/^confirm_booking:(\d+)$/, async (ctx) => {
    await handleClientBookingAction(ctx, 'confirm', Number(ctx.match[1]));
  });
  bot.callbackQuery(/^reschedule_req:(\d+)$/, async (ctx) => {
    await handleClientBookingAction(ctx, 'reschedule', Number(ctx.match[1]));
  });
  bot.callbackQuery(/^cancel_booking:(\d+)$/, async (ctx) => {
    await handleClientBookingAction(ctx, 'cancel', Number(ctx.match[1]));
  });

  // Reply keyboard buttons & free-text input
  bot.on('message', async (ctx) => {
    const text = ctx.message?.text;

    if (text === BOT_TEXTS.ru.btnBook || text === BOT_TEXTS.uz.btnBook) {
      await sendSpecialistSelection(ctx);
      return;
    }
    if (text === BOT_TEXTS.ru.btnMyBookings || text === BOT_TEXTS.uz.btnMyBookings) {
      await showMyBookings(ctx);
      return;
    }
    if (text === BOT_TEXTS.ru.btnChangeLang || text === BOT_TEXTS.uz.btnChangeLang) {
      await ctx.reply(BOT_TEXTS.ru.welcomeChooseLang, {
        parse_mode: 'HTML',
        reply_markup: buildLanguageKeyboard(),
      });
      return;
    }

    const handled = await handleBookingTextOrContact(ctx);
    if (!handled) {
      const lang = await getClientLanguage(ctx);
      await ctx.reply(getBotTexts(lang).mainMenuTitle, {
        reply_markup: buildMainMenuKeyboard(lang),
      });
    }
  });

  bot.catch((err) => {
    console.error('[TelegramBot] Unhandled error:', err);
  });

  cachedBot = bot;
  return bot;
}
