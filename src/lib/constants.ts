import type {
  BookingSource,
  BookingStatus,
  ClientLanguage,
  MountType,
  PaymentMethod,
  PaymentStatus,
  ProductInterest,
} from '@/db/schema';

export const TASHKENT_DISTRICTS = [
  'Bektemir',
  'Chilonzor',
  'Mirabad',
  'Mirzo Ulugbek',
  'Olmazor',
  'Sergeli',
  'Shayxontohur',
  'Uchtepa',
  'Yakkasaray',
  'Yashnobod',
  'Yunusabad',
  'Yangihayot',
] as const;

export const DISTRICT_LABELS: Record<(typeof TASHKENT_DISTRICTS)[number], { ru: string; uz: string }> = {
  Bektemir: { ru: 'Бектемирский', uz: 'Bektemir' },
  Chilonzor: { ru: 'Чиланзарский', uz: 'Chilonzor' },
  Mirabad: { ru: 'Мирабадский', uz: 'Mirobod' },
  'Mirzo Ulugbek': { ru: 'Мирзо-Улугбекский', uz: 'Mirzo Ulug‘bek' },
  Olmazor: { ru: 'Алмазарский', uz: 'Olmazor' },
  Sergeli: { ru: 'Сергелийский', uz: 'Sergeli' },
  Shayxontohur: { ru: 'Шайхантахурский', uz: 'Shayxontohur' },
  Uchtepa: { ru: 'Учтепинский', uz: 'Uchtepa' },
  Yakkasaray: { ru: 'Яккасарайский', uz: 'Yakkasaroy' },
  Yashnobod: { ru: 'Яшнабадский', uz: 'Yashnobod' },
  Yunusabad: { ru: 'Юнусабадский', uz: 'Yunusobod' },
  Yangihayot: { ru: 'Янгихаётский', uz: 'Yangihayot' },
};

export interface CatalogSystemItem {
  id: Exclude<ProductInterest, 'consultation'>;
  index: string;
  title: { ru: string; uz: string };
  subtitle: { ru: string; uz: string };
  lightTransmission: string;
  widthRange: string;
  pricePerSqmUzs: number;
  warrantyMonths: number;
  image: string;
  specs: { ru: string[]; uz: string[] };
}

export const CATALOG_SYSTEMS: CatalogSystemItem[] = [
  {
    id: 'combo',
    index: '01',
    title: { ru: 'Комбо (День-Ночь)', uz: 'Kombo (Kun-Tun)' },
    subtitle: {
      ru: 'Двухслойное полотно с чередованием прозрачных и плотных ламелей для точной дозировки света.',
      uz: 'Yorug‘likni aniq boshqarish uchun shaffof va zich chiziqlari almashinadigan ikki qavatli mato.',
    },
    lightTransmission: '15–75%',
    widthRange: '400 – 2400 mm',
    pricePerSqmUzs: 210000,
    warrantyMonths: 24,
    image: '/images/system-combo.jpg',
    specs: {
      ru: ['Алюминиевый короб Besta / Mini', 'Плавная регулировка без подъема', 'Антистатическая пропитка'],
      uz: ['Besta / Mini alyuminiy quti', 'Ko‘tarmasdan silliq boshqaruv', 'Antistatik qoplama'],
    },
  },
  {
    id: 'roller',
    index: '02',
    title: { ru: 'Рулонные шторы Blackout', uz: 'Rulonli pardalar Blackout' },
    subtitle: {
      ru: 'Трехслойное светонепроницаемое полотно для спален, детских и переговорных комнат.',
      uz: 'Yotoqxona, bolalar xonasi va majlis zallari uchun uch qavatli yorug‘lik o‘tkazmaydigan mato.',
    },
    lightTransmission: '0–5%',
    widthRange: '450 – 2800 mm',
    pricePerSqmUzs: 185000,
    warrantyMonths: 24,
    image: '/images/system-roller.jpg',
    specs: {
      ru: ['100% затемнение и термозащита', 'Боковые направляющие от засвета', 'Бесшумный цепочный механизм'],
      uz: ['100% qorong‘ilashtirish va issiqlikdan himoya', 'Yon yo‘naltiruvchilar', 'Shovqinsiz zanjirli mexanizm'],
    },
  },
  {
    id: 'plisse',
    index: '03',
    title: { ru: 'Шторы Плиссе', uz: 'Plisse pardalar' },
    subtitle: {
      ru: 'Архитектурная гофрированная система с открытием сверху вниз и снизу вверх на сложные проемы.',
      uz: 'Murakkab oynalar uchun yuqoridan pastga va pastdan yuqoriga ochiladigan me’moriy tizim.',
    },
    lightTransmission: '20–60%',
    widthRange: '350 – 1800 mm',
    pricePerSqmUzs: 340000,
    warrantyMonths: 24,
    image: '/images/system-plisse.jpg',
    specs: {
      ru: ['Монтаж на откидные створки и арки', 'Фиксация в любой точке высоты', 'Компактная сборка в 35 мм'],
      uz: ['Ochiladigan rom va arkalarga o‘rnatish', 'Istalgan balandlikda qotirish', '35 mm ixcham yig‘ilish'],
    },
  },
  {
    id: 'horizontal',
    index: '04',
    title: { ru: 'Горизонтальные жалюзи', uz: 'Gorizontal jalyuzilar' },
    subtitle: {
      ru: 'Алюминиевые и деревянные ламели 25/50 мм для кабинетов, лоджий и минималистичных интерьеров.',
      uz: 'Kabinetlar, lodjiya va zamonaviy interyerlar uchun 25/50 mm alyuminiy va yog‘och lamellar.',
    },
    lightTransmission: '5–85%',
    widthRange: '350 – 2200 mm',
    pricePerSqmUzs: 165000,
    warrantyMonths: 18,
    image: '/images/system-horizontal.jpg',
    specs: {
      ru: ['Устойчивость к влаге и перепадам t°', 'Поворот ламелей на 180°', 'Легкая сухая и влажная очистка'],
      uz: ['Namlik va harorat o‘zgarishiga chidamli', 'Lamellarni 180° burish', 'Quruq va nam tozalashga qulay'],
    },
  },
  {
    id: 'vertical',
    index: '05',
    title: { ru: 'Вертикальные жалюзи', uz: 'Vertikal jalyuzilar' },
    subtitle: {
      ru: 'Практичное решение для панорамных окон, офисов и зонирования больших помещений.',
      uz: 'Panoramali derazalar, ofislar va katta xonalarni bo‘lish uchun amaliy yechim.',
    },
    lightTransmission: '10–80%',
    widthRange: '600 – 4000 mm',
    pricePerSqmUzs: 140000,
    warrantyMonths: 18,
    image: '/images/system-vertical.jpg',
    specs: {
      ru: ['Ширина ламели 89 мм и 127 мм', 'Сдвиг от центра или к краю', 'Пылеотталкивающая ткань'],
      uz: ['89 mm va 127 mm lamel kengligi', 'Markazdan yoki chetga surish', 'Chang qaytarmaydigan mato'],
    },
  },
];

export const PRODUCT_LABELS: Record<ProductInterest, { ru: string; uz: string }> = {
  combo: { ru: 'Комбо (День-Ночь)', uz: 'Kombo (Kun-Tun)' },
  roller: { ru: 'Рулонные шторы', uz: 'Rulonli pardalar' },
  plisse: { ru: 'Шторы Плиссе', uz: 'Plisse pardalar' },
  horizontal: { ru: 'Горизонтальные жалюзи', uz: 'Gorizontal jalyuzi' },
  vertical: { ru: 'Вертикальные жалюзи', uz: 'Vertikal jalyuzi' },
  consultation: { ru: 'Нужна консультация на месте', uz: 'Joyida maslahat kerak' },
};

export const MOUNT_LABELS: Record<MountType, { ru: string; uz: string }> = {
  wall: { ru: 'На стену (с перекрытием)', uz: 'Devorga (qoplama bilan)' },
  ceiling: { ru: 'В потолок / нишу', uz: 'Shiftga / nishaga' },
  recess: { ru: 'Внутри оконного проема', uz: 'Deraza o‘yiq ichiga' },
  sash: { ru: 'На каждую створку', uz: 'Har bir tabaqaga alohida' },
};

export const STATUS_LABELS: Record<BookingStatus, { ru: string; uz: string }> = {
  NEW: { ru: 'Новая', uz: 'Yangi' },
  CONFIRMED: { ru: 'Подтверждена', uz: 'Tasdiqlangan' },
  RESCHEDULED: { ru: 'Перенесена', uz: 'Ko‘chirilgan' },
  MEASURED: { ru: 'Замер выполнен', uz: 'O‘lchov bajarildi' },
  IN_PRODUCTION: { ru: 'В производстве', uz: 'Ishlab chiqarishda' },
  READY: { ru: 'Готово к монтажу', uz: 'O‘rnatishga tayyor' },
  INSTALLED: { ru: 'Завершено', uz: 'Yakunlangan' },
  CANCELED: { ru: 'Отменена', uz: 'Bekor qilingan' },
};

export const SOURCE_LABELS: Record<BookingSource, { ru: string; uz: string }> = {
  landing: { ru: 'Сайт', uz: 'Sayt' },
  telegram: { ru: 'Telegram', uz: 'Telegram' },
  manual: { ru: 'Звонок / Ручная', uz: 'Qo‘ng‘iroq' },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, { ru: string; uz: string }> = {
  cash: { ru: 'Наличные', uz: 'Naqd' },
  card: { ru: 'Карта (Uzcard/Humo)', uz: 'Karta' },
  transfer: { ru: 'Перечисление', uz: 'O‘tkazma' },
  mixed: { ru: 'Смешанная', uz: 'Aralash' },
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, { ru: string; uz: string }> = {
  unpaid: { ru: 'Не оплачен', uz: 'To‘lanmagan' },
  partial: { ru: 'Аванс внесен', uz: 'Avans to‘langan' },
  paid: { ru: 'Оплачен полностью', uz: 'To‘liq to‘langan' },
};

/**
 * Normalizes Uzbekistan phone numbers to +998XXXXXXXXX (13 chars).
 * Returns null if the input does not represent a valid 9-digit local UZ number.
 */
export function normalizeUzPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('998')) {
    return `+${digits}`;
  }
  if (digits.length === 9) {
    return `+998${digits}`;
  }
  if (digits.length === 10 && digits.startsWith('0')) {
    return `+998${digits.slice(1)}`;
  }
  return null;
}

export function formatPhoneDisplay(phone: string): string {
  const clean = phone.replace(/\D/g, '');
  if (clean.length === 12 && clean.startsWith('998')) {
    return `+998 ${clean.slice(3, 5)} ${clean.slice(5, 8)} ${clean.slice(8, 10)} ${clean.slice(10, 12)}`;
  }
  return phone;
}

export function formatUzs(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  const safe = Number.isFinite(num) ? Math.round(num) : 0;
  return `${safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} UZS`;
}

/**
 * Returns current time shifted to Asia/Tashkent (UTC+5, no DST).
 */
export function getTashkentNow(): { dateStr: string; timeStr: string; dayOfWeek: number } {
  const now = new Date();
  const tashkent = new Date(now.getTime() + 5 * 60 * 60 * 1000);
  const dateStr = tashkent.toISOString().slice(0, 10);
  const timeStr = tashkent.toISOString().slice(11, 16);
  const dayOfWeek = tashkent.getUTCDay();
  return { dateStr, timeStr, dayOfWeek };
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + days));
  return utc.toISOString().slice(0, 10);
}

export function getDayOfWeekFromDateStr(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function formatDateShort(dateStr: string, lang: ClientLanguage = 'ru'): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const weekdaysRu = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const weekdaysUz = ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'];
  const wd = lang === 'uz' ? weekdaysUz[dt.getUTCDay()] : weekdaysRu[dt.getUTCDay()];
  return `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y} (${wd})`;
}

export function formatDateDots(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  if (!y || !m || !d) return dateStr;
  return `${d}.${m}.${y}`;
}
