import { asc, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import {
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
  TASHKENT_DISTRICTS,
} from './constants';
import {
  buildBookingCreatedClientMessage,
  notifyAdminNewBooking,
  notifyClient,
} from './notifications';
import { createBookingAtomic, getNearestAvailableSlot, getSlotsForDate, SlotUnavailableError } from './slots';

export interface AssistantDraft {
  language: ClientLanguage;
  specialistId?: number | null; // undefined = not chosen yet; null = any available
  specialistName?: string | null;
  productInterest?: ProductInterest;
  district?: (typeof TASHKENT_DISTRICTS)[number];
  visitDate?: string;
  timeSlot?: string;
  fullName?: string;
  phone?: string;
  address?: string;
  clientNote?: string;
}

export interface AssistantQuickOption {
  label: string;
  sublabel?: string;
  actionType:
    | 'select_specialist'
    | 'select_product'
    | 'select_district'
    | 'select_date'
    | 'select_slot'
    | 'confirm'
    | 'reset';
  value: string;
}

export interface AssistantResponse {
  reply: string;
  draft: AssistantDraft;
  expecting:
    | 'specialist'
    | 'product'
    | 'district'
    | 'date'
    | 'slot'
    | 'contact'
    | 'confirm'
    | 'done';
  options: AssistantQuickOption[];
  createdBooking?: {
    bookingId: number;
    visitDate: string;
    timeSlot: string;
    specialistName: string | null;
    telegramDeeplink: string;
  };
}

export interface AssistantAction {
  type: AssistantQuickOption['actionType'] | 'submit_contact';
  value?: string;
  fullName?: string;
  phone?: string;
  address?: string;
}

const PRODUCT_KEYWORDS: Array<{ id: ProductInterest; terms: string[] }> = [
  { id: 'tulle', terms: ['тюл', 'tyul', 'тюлев'] },
  { id: 'double', terms: ['дабл', 'double', 'dabl', 'двойн'] },
  { id: 'photoprint', terms: ['фото', 'photo', 'foto', 'печать', 'нанесен', 'fotoparda'] },
  { id: 'cassette', terms: ['кассет', 'kasset', 'короб'] },
  { id: 'mini', terms: ['мини', 'mini'] },
  { id: 'combo', terms: ['комбо', 'день-ночь', 'день ночь', 'kombo', 'kun-tun', 'kun tun', 'зебра'] },
  { id: 'roller', terms: ['ролла', 'ролло', 'rollo', 'rolla', 'рулон', 'блэкаут', 'blackout', 'rulon'] },
  { id: 'plisse', terms: ['плиссе', 'plisse', 'гофре', 'honeycomb', 'хани'] },
  { id: 'horizontal', terms: ['горизонт', 'алюмин', 'дерев', 'gorizontal'] },
  { id: 'vertical', terms: ['вертикал', 'vertikal', 'офис'] },
  { id: 'consultation', terms: ['консульт', 'не знаю', 'подскаж', 'maslahat'] },
];

const TIME_WINDOWS = ['09:00-11:00', '11:00-13:00', '14:00-16:00', '16:00-18:00', '18:00-20:00'];

function detectDistrictFromText(text: string): (typeof TASHKENT_DISTRICTS)[number] | undefined {
  const lower = text.toLowerCase();
  for (const d of TASHKENT_DISTRICTS) {
    const ru = DISTRICT_LABELS[d].ru.toLowerCase().replace('ский', '');
    const uz = DISTRICT_LABELS[d].uz.toLowerCase().replace('‘', "'");
    if (
      lower.includes(d.toLowerCase()) ||
      lower.includes(ru) ||
      lower.includes(uz)
    ) {
      return d;
    }
  }
  // Common Russian/Uzbek spellings
  if (lower.includes('мирзо') || lower.includes('mirzo')) return 'Mirzo Ulugbek';
  if (lower.includes('юнусаб') || lower.includes('yunus')) return 'Yunusabad';
  if (lower.includes('чиланз') || lower.includes('chilonz')) return 'Chilonzor';
  if (lower.includes('яккасар') || lower.includes('yakkasar')) return 'Yakkasaray';
  if (lower.includes('мирабад') || lower.includes('mirobod')) return 'Mirabad';
  if (lower.includes('шайхант') || lower.includes('shayxont')) return 'Shayxontohur';
  if (lower.includes('учтеп') || lower.includes('uchtep')) return 'Uchtepa';
  if (lower.includes('яшнаб') || lower.includes('yashnob')) return 'Yashnobod';
  if (lower.includes('сергел') || lower.includes('sergel')) return 'Sergeli';
  if (lower.includes('алмаз') || lower.includes('olmaz')) return 'Olmazor';
  if (lower.includes('бектем') || lower.includes('bektem')) return 'Bektemir';
  if (lower.includes('янгиха') || lower.includes('yangih')) return 'Yangihayot';
  return undefined;
}

function detectDateFromText(text: string): string | undefined {
  const lower = text.toLowerCase();
  const { dateStr: today } = getTashkentNow();
  if (lower.includes('послезавтра') || lower.includes('indinga')) {
    return addDaysToDateStr(today, 2);
  }
  if (lower.includes('завтра') || lower.includes('ertaga')) {
    return addDaysToDateStr(today, 1);
  }
  if (lower.includes('сегодня') || lower.includes('bugun')) {
    return today;
  }
  const isoMatch = lower.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (isoMatch) return isoMatch[1];

  const dotMatch = lower.match(/\b(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?\b/);
  if (dotMatch) {
    const dd = dotMatch[1].padStart(2, '0');
    const mm = dotMatch[2].padStart(2, '0');
    const yyyy = dotMatch[3] || today.slice(0, 4);
    return `${yyyy}-${mm}-${dd}`;
  }

  const monthMap: Record<string, string> = {
    январ: '01', yanvar: '01',
    феврал: '02', fevral: '02',
    март: '03', mart: '03',
    апрел: '04', aprel: '04',
    мая: '05', май: '05', may: '05',
    июн: '06', iyun: '06',
    июл: '07', iyul: '07',
    август: '08', avgust: '08',
    сентябр: '09', sentabr: '09',
    октябр: '10', oktabr: '10',
    ноябр: '11', noyabr: '11',
    декабр: '12', dekabr: '12',
  };
  const wordDateMatch = lower.match(/\b(\d{1,2})\s+([а-яa-z‘']+)/);
  if (wordDateMatch) {
    const dd = wordDateMatch[1].padStart(2, '0');
    const mWord = wordDateMatch[2];
    const foundMonth = Object.entries(monthMap).find(([prefix]) => mWord.startsWith(prefix));
    if (foundMonth) {
      return `${today.slice(0, 4)}-${foundMonth[1]}-${dd}`;
    }
  }
  return undefined;
}

function detectSlotFromText(text: string): string | undefined {
  const lower = text.toLowerCase();
  for (const w of TIME_WINDOWS) {
    const start = w.slice(0, 5);
    if (lower.includes(start)) {
      return w;
    }
  }
  // Map arbitrary hour like 15:00, 15-00, 15.00, "в 15" into the corresponding 2h window
  const hourMatch = lower.match(/\b(0?[9]|1[0-9]|20)[:.\-]([0-5]\d)\b/) || lower.match(/\bв\s+(0?[9]|1[0-9]|20)\b/);
  if (hourMatch) {
    const hr = Number(hourMatch[1]);
    if (hr >= 9 && hr < 11) return '09:00-11:00';
    if (hr >= 11 && hr < 14) return '11:00-13:00';
    if (hr >= 14 && hr < 16) return '14:00-16:00';
    if (hr >= 16 && hr < 18) return '16:00-18:00';
    if (hr >= 18 && hr <= 20) return '18:00-20:00';
  }
  if (lower.includes('утром') || lower.includes('ertalab')) return '09:00-11:00';
  if (lower.includes('днем') || lower.includes('обед') || lower.includes('kunduzi')) return '14:00-16:00';
  if (lower.includes('вечер') || lower.includes('kechqurun')) return '18:00-20:00';
  return undefined;
}

function detectProductFromText(text: string): ProductInterest | undefined {
  const lower = text.toLowerCase();
  for (const item of PRODUCT_KEYWORDS) {
    if (item.terms.some((t) => lower.includes(t))) {
      return item.id;
    }
  }
  return undefined;
}

export async function processAssistantTurn(params: {
  draft: AssistantDraft;
  message?: string;
  action?: AssistantAction;
}): Promise<AssistantResponse> {
  const db = await getDb();
  const activeSpecs = await db
    .select()
    .from(specialists)
    .where(eq(specialists.isActive, true))
    .orderBy(asc(specialists.id));

  let draft: AssistantDraft = { ...params.draft };
  const lang: ClientLanguage = draft.language || 'ru';
  const text = params.message?.trim() || '';

  // 1. Apply explicit quick-action if sent
  if (params.action) {
    const a = params.action;
    if (a.type === 'reset') {
      draft = { language: lang };
    } else if (a.type === 'select_specialist') {
      if (a.value === 'any') {
        draft.specialistId = null;
        draft.specialistName = null;
      } else {
        const spec = activeSpecs.find((s) => String(s.id) === a.value);
        if (spec) {
          draft.specialistId = spec.id;
          draft.specialistName = spec.fullName;
          // Reset slot if previously picked, since availability depends on specialist
          draft.timeSlot = undefined;
        }
      }
    } else if (a.type === 'select_product' && a.value) {
      draft.productInterest = a.value as ProductInterest;
    } else if (a.type === 'select_district' && a.value) {
      draft.district = a.value as (typeof TASHKENT_DISTRICTS)[number];
    } else if (a.type === 'select_date' && a.value) {
      draft.visitDate = a.value;
      draft.timeSlot = undefined;
    } else if (a.type === 'select_slot' && a.value) {
      draft.timeSlot = a.value;
    } else if (a.type === 'submit_contact') {
      if (a.fullName) draft.fullName = a.fullName.trim();
      if (a.phone) {
        const norm = normalizeUzPhone(a.phone);
        if (norm) draft.phone = norm;
      }
      if (a.address) draft.address = a.address.trim();
    } else if (a.type === 'confirm') {
      return finalizeAssistantBooking(draft, activeSpecs);
    }
  }

  // 2. Parse free-text message entities (NLU)
  let priceHint = '';
  if (text) {
    const lower = text.toLowerCase();

    if (
      lower.includes('цена') ||
      lower.includes('сколько') ||
      lower.includes('прайс') ||
      lower.includes('narx') ||
      lower.includes('qancha')
    ) {
      priceHint =
        lang === 'uz'
          ? 'Prais (01.10.2025): Kombo 100 000 UZS dan, Rollo 130 000 UZS dan, Tyul 230 000 UZS dan, Plisse 100 000 UZS dan (0,5 m² gacha), Double 250 000 UZS dan, Kassetali 220 000 UZS dan, Mini 130 000 UZS dan. Yakuniy hisob o‘lchovda aniqlanadi.\n\n'
          : 'Прайс-лист (ориентиры от 01.10.2025): Комбо от 100 000 UZS, Ролло от 130 000 UZS, Тюлевые от 230 000 UZS, Плиссе от 100 000 UZS (до 0,5 м²), Double от 250 000 UZS, Кассетные от 220 000 UZS, Мини от 130 000 UZS. Точный расчет уточняется на замере.\n\n';
    }

    if (lower.includes('любой') || lower.includes('без разницы') || lower.includes('istalgan')) {
      draft.specialistId = null;
      draft.specialistName = null;
    } else {
      for (const s of activeSpecs) {
        const nameLower = s.fullName.toLowerCase();
        const parts = nameLower.split(/\s+/).map((p) => p.replace(/[ьй]$/, ''));
        const latinAliases =
          nameLower.includes('баходир') || nameLower.includes('максудов')
            ? ['bahodir', 'baxodir', 'maksudov', 'maqsudov']
            : nameLower.includes('акмаль')
              ? ['akmal']
              : nameLower.includes('илхом')
                ? ['ilhom', 'ilxom']
                : [];
        if (
          parts.some((p) => p.length >= 3 && lower.includes(p)) ||
          latinAliases.some((a) => lower.includes(a))
        ) {
          draft.specialistId = s.id;
          draft.specialistName = s.fullName;
          break;
        }
      }
    }

    const prod = detectProductFromText(text);
    if (prod) draft.productInterest = prod;

    const dist = detectDistrictFromText(text);
    if (dist) draft.district = dist;

    const dt = detectDateFromText(text);
    if (dt) {
      draft.visitDate = dt;
      draft.timeSlot = undefined;
    }

    const sl = detectSlotFromText(text);
    if (sl) draft.timeSlot = sl;

    const phoneCandidate = normalizeUzPhone(text);
    if (phoneCandidate && text.replace(/\D/g, '').length >= 9) {
      draft.phone = phoneCandidate;
    }
  }

  // 3. Determine next step & build live DB-backed recommendations
  // Step A: Specialist selection (optional — user can pick a specific master or "any")
  if (draft.specialistId === undefined) {
    // Score specialists if district or product already mentioned
    const specOptions: AssistantQuickOption[] = await Promise.all(
      activeSpecs.map(async (s) => {
        const nearest = await getNearestAvailableSlot(14, s.id);
        const role = lang === 'uz' ? s.roleTitleUz : s.roleTitleRu;
        const nearText = nearest
          ? `${formatDateDots(nearest.date)} ${nearest.timeSlot.replace('-', '–')}`
          : lang === 'uz'
            ? 'yaqin kunlarda band'
            : 'нет слотов';
        return {
          label: s.fullName,
          sublabel: `${role} · ${s.experienceYears} ${lang === 'uz' ? 'yil' : 'лет'} · ${nearText}`,
          actionType: 'select_specialist' as const,
          value: String(s.id),
        };
      })
    );

    specOptions.push({
      label: lang === 'uz' ? 'Istalgan bo‘sh mutaxassis' : 'Любой свободный специалист',
      sublabel:
        lang === 'uz'
          ? 'Eng yaqin bo‘sh vaqt bo‘yicha avtomatik tanlash'
          : 'Автоматический подбор на ближайшее удобное время',
      actionType: 'select_specialist',
      value: 'any',
    });

    const reply =
      lang === 'uz'
        ? 'Assalomu alaykum! Men COMBO.UZ yordamchisiman. Sizga aniq bir mutaxassisni tanlashda va o‘lchovga yozilishda yordam beraman.\n\nQaysi mutaxassisga yozilishni xohlaysiz? (yoki tizim / tuman nomini yozing)'
        : 'Здравствуйте! Я ассистент записи COMBO.UZ. Помогу подобрать специалиста и сразу забронировать удобное время замера.\n\nВыберите конкретного мастера или вариант «Любой свободный» (можно также написать запрос свободным текстом, например: «Комбо в Мирзо-Улугбекский район к Баходиру на завтра»):';

    return {
      reply: priceHint + reply,
      draft,
      expecting: 'specialist',
      options: specOptions,
    };
  }

  // Step B: Product system
  if (!draft.productInterest) {
    const productOptions: AssistantQuickOption[] = (
      Object.keys(PRODUCT_LABELS) as ProductInterest[]
    ).map((id) => ({
      label: PRODUCT_LABELS[id][lang],
      actionType: 'select_product',
      value: id,
    }));

    const specNote = draft.specialistName
      ? lang === 'uz'
        ? `Mutaxassis: ${draft.specialistName}.`
        : `Выбран специалист: ${draft.specialistName}.`
      : lang === 'uz'
        ? 'Mutaxassis: istalgan bo‘sh usta.'
        : 'Выбор: любой свободный специалист.';

    return {
      reply:
        lang === 'uz'
          ? `${specNote}\n\nQaysi turdagi jalyuzi yoki parda tizimi sizni qiziqtiradi?`
          : `${specNote}\n\nКакая система жалюзи или рулонных штор вас интересует?`,
      draft,
      expecting: 'product',
      options: productOptions,
    };
  }

  // Step C: District
  if (!draft.district) {
    const districtOptions: AssistantQuickOption[] = TASHKENT_DISTRICTS.map((d) => ({
      label: DISTRICT_LABELS[d][lang],
      actionType: 'select_district',
      value: d,
    }));

    return {
      reply:
        lang === 'uz'
          ? `Tizim: ${PRODUCT_LABELS[draft.productInterest].uz}.\n\nToshkentning qaysi tumaniga mutaxassis chaqiramiz?`
          : `Система: ${PRODUCT_LABELS[draft.productInterest].ru}.\n\nВ какой район Ташкента нужен выезд?`,
      draft,
      expecting: 'district',
      options: districtOptions,
    };
  }

  // Step D: Date (filtered by chosen specialist!)
  if (!draft.visitDate) {
    const { dateStr: today } = getTashkentNow();
    const dateOptions: AssistantQuickOption[] = [];

    for (let offset = 0; offset < 12; offset++) {
      const d = addDaysToDateStr(today, offset);
      const dayData = await getSlotsForDate(d, draft.specialistId ?? null);
      const freeCount = dayData.slots.filter((s) => s.isAvailable).length;
      if (!dayData.isDayClosed && freeCount > 0) {
        dateOptions.push({
          label: formatDateShort(d, lang),
          sublabel: `${freeCount} ${lang === 'uz' ? "bo'sh" : 'своб.'}`,
          actionType: 'select_date',
          value: d,
        });
      }
      if (dateOptions.length >= 6) break;
    }

    return {
      reply:
        lang === 'uz'
          ? `${draft.specialistName || 'Mutaxassis'} uchun bo‘sh kunlardan birini tanlang:`
          : `Выберите удобную дату выезда (${draft.specialistName || 'любой свободный специалист'}):`,
      draft,
      expecting: 'date',
      options: dateOptions,
    };
  }

  // Step E: Time slot for chosen date + specialist
  if (!draft.timeSlot) {
    const dayData = await getSlotsForDate(draft.visitDate, draft.specialistId ?? null);
    const available = dayData.slots.filter((s) => s.isAvailable);

    if (dayData.isDayClosed || available.length === 0) {
      draft.visitDate = undefined;
      return processAssistantTurn({ draft });
    }

    const slotOptions: AssistantQuickOption[] = available.map((s) => ({
      label: s.timeSlot.replace('-', '–'),
      sublabel: lang === 'uz' ? "Bo'sh" : 'Свободно',
      actionType: 'select_slot',
      value: s.timeSlot,
    }));

    return {
      reply:
        lang === 'uz'
          ? `Sana: ${formatDateShort(draft.visitDate, lang)}. Qulay vaqt oralig‘ini tanlang:`
          : `Дата: ${formatDateShort(draft.visitDate, lang)}. Выберите свободный интервал:`,
      draft,
      expecting: 'slot',
      options: slotOptions,
    };
  }

  // Step F: Contact info (name, phone, address)
  if (!draft.fullName || !draft.phone || !draft.address) {
    return {
      reply:
        lang === 'uz'
          ? `Vaqt tanlandi: ${formatDateDots(draft.visitDate)}, ${draft.timeSlot.replace('-', '–')}.\nYakunlash uchun ismingiz, telefon raqamingiz (+998) va aniq manzilingizni kiriting:`
          : `Слот выбран: ${formatDateDots(draft.visitDate)}, ${draft.timeSlot.replace('-', '–')}.\nДля оформления записи укажите имя, телефон (+998) и точный адрес:`,
      draft,
      expecting: 'contact',
      options: [],
    };
  }

  // Step G: Confirm summary
  const summaryLines =
    lang === 'uz'
      ? [
          `Ma'lumotlarni tekshiring:`,
          `• Mutaxassis: ${draft.specialistName || 'Istalgan bo‘sh mutaxassis'}`,
          `• Sana va vaqt: ${formatDateDots(draft.visitDate)}, ${draft.timeSlot.replace('-', '–')}`,
          `• Tizim: ${PRODUCT_LABELS[draft.productInterest].uz}`,
          `• Tuman / Manzil: ${DISTRICT_LABELS[draft.district].uz}, ${draft.address}`,
          `• Mijoz: ${draft.fullName} (${draft.phone})`,
          ``,
          `Buyurtma berilganda — o‘lchov, o‘rnatish va dizayner yordami bepul. Buyurtma berilmagan taqdirda mutaxassis tashrifi xizmati — 100 000 UZS.`,
        ]
      : [
          `Проверьте параметры выезда:`,
          `• Специалист: ${draft.specialistName || 'Любой свободный специалист'}`,
          `• Дата и время: ${formatDateDots(draft.visitDate)}, ${draft.timeSlot.replace('-', '–')}`,
          `• Система: ${PRODUCT_LABELS[draft.productInterest].ru}`,
          `• Район / Адрес: ${DISTRICT_LABELS[draft.district].ru}, ${draft.address}`,
          `• Клиент: ${draft.fullName} (${draft.phone})`,
          ``,
          `При заказе — замер, установка и помощь дизайнера бесплатно. При отсутствии заказа услуга выезда специалиста — 100 000 UZS.`,
        ];

  return {
    reply: summaryLines.join('\n'),
    draft,
    expecting: 'confirm',
    options: [
      {
        label: lang === 'uz' ? 'Arizani tasdiqlash' : 'Подтвердить запись',
        actionType: 'confirm',
        value: 'confirm',
      },
      {
        label: lang === 'uz' ? 'Boshidan boshlash' : 'Начать заново',
        actionType: 'reset',
        value: 'reset',
      },
    ],
  };
}

async function finalizeAssistantBooking(
  draft: AssistantDraft,
  activeSpecs: Array<{ id: number; fullName: string }>
): Promise<AssistantResponse> {
  const lang = draft.language || 'ru';
  if (
    !draft.visitDate ||
    !draft.timeSlot ||
    !draft.district ||
    !draft.address ||
    !draft.fullName ||
    !draft.phone ||
    !draft.productInterest
  ) {
    return processAssistantTurn({ draft });
  }

  const specName =
    draft.specialistId && !draft.specialistName
      ? activeSpecs.find((s) => s.id === draft.specialistId)?.fullName ?? null
      : draft.specialistName ?? null;

  try {
    const { booking, client } = await createBookingAtomic({
      fullName: draft.fullName,
      phone: draft.phone,
      language: lang,
      district: draft.district,
      address: draft.address,
      visitDate: draft.visitDate,
      timeSlot: draft.timeSlot,
      productInterest: draft.productInterest,
      specialistId: draft.specialistId ?? null,
      clientNote: draft.clientNote ?? null,
      source: 'landing',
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
        specialistName: specName,
        source: 'landing (assistant)',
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
              specialistName: specName,
            }),
          })
        : Promise.resolve(),
    ]);

    const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'bazaklientov_bot';
    const telegramDeeplink = `https://t.me/${botUsername}?start=booking_${booking.id}`;

    const reply =
      lang === 'uz'
        ? `Ariza #${booking.id} muvaffaqiyatli rasmiylashtirildi!\n${specName ? `Mutaxassis: ${specName}\n` : ''}Tashrif: ${formatDateDots(booking.visitDate)}, ${booking.timeSlot.replace('-', '–')}.`
        : `Заявка #${booking.id} успешно оформлена!\n${specName ? `Специалист: ${specName}\n` : ''}Дата и время: ${formatDateDots(booking.visitDate)}, ${booking.timeSlot.replace('-', '–')}.`;

    return {
      reply,
      draft: { language: lang },
      expecting: 'done',
      options: [
        {
          label: lang === 'uz' ? 'Yana ariza yaratish' : 'Оформить еще одну запись',
          actionType: 'reset',
          value: 'reset',
        },
      ],
      createdBooking: {
        bookingId: booking.id,
        visitDate: booking.visitDate,
        timeSlot: booking.timeSlot,
        specialistName: specName,
        telegramDeeplink,
      },
    };
  } catch (err) {
    if (err instanceof SlotUnavailableError) {
      draft.timeSlot = undefined;
      const next = await processAssistantTurn({ draft });
      return {
        ...next,
        reply:
          (lang === 'uz'
            ? "Tanlangan vaqt hozirgina band bo'ldi. Boshqa vaqtni tanlang:\n\n"
            : 'Выбранный слот только что заняли. Пожалуйста, выберите другое время:\n\n') +
          next.reply,
      };
    }
    throw err;
  }
}
