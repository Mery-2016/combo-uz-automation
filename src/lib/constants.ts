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
  priceLabel?: { ru: string; uz: string };
  warrantyMonths: number;
  image: string;
  specs: { ru: string[]; uz: string[] };
}

export const CATALOG_SYSTEMS: CatalogSystemItem[] = [
  {
    id: 'combo',
    index: '01',
    title: { ru: 'Рулонные шторы «Комбо» (День-Ночь)', uz: 'Rulonli pardalar «Kombo» (Kun-Tun)' },
    subtitle: {
      ru: 'Двухслойное полотно с чередованием прозрачных и плотных полос. Общий карниз, кассета или мини.',
      uz: 'Shaffof va zich chiziqlari almashinadigan ikki qavatli mato. Umumiy karniz, kasseta yoki mini.',
    },
    lightTransmission: '15–75%',
    widthRange: '400 – 2400 mm',
    pricePerSqmUzs: 100000,
    priceLabel: { ru: 'от 100 000 UZS', uz: '100 000 UZS dan' },
    warrantyMonths: 24,
    image: '/images/system-combo.jpg',
    specs: {
      ru: ['Коллекции Китай / Турция / SNJ / BLK', 'Общий карниз, кассета, мини', 'Плавная регулировка света'],
      uz: ['Xitoy / Turkiya / SNJ / BLK to‘plamlari', 'Umumiy karniz, kasseta, mini', 'Yorug‘likni silliq boshqarish'],
    },
  },
  {
    id: 'tulle',
    index: '02',
    title: { ru: 'Тюлевые жалюзи (День-Ночь)', uz: 'Tyul jalyuzilar (Kun-Tun)' },
    subtitle: {
      ru: 'Воздушная тюлевая основа с поворотными вертикальными ламелями: эффект штор и точный контроль света.',
      uz: 'Aylanadigan vertikal lamelli nafis tyul asos: parda ko‘rinishi va yorug‘likni aniq nazorat qilish.',
    },
    lightTransmission: '10–80%',
    widthRange: '600 – 4000 mm',
    pricePerSqmUzs: 230000,
    priceLabel: { ru: 'от 230 000 UZS', uz: '230 000 UZS dan' },
    warrantyMonths: 24,
    image: '/images/system-tulle.jpg',
    specs: {
      ru: ['Серии TREND, MILLA, PRINT, KORD, CHINA', 'Мягкое рассеивание дневного света', 'Подходит для гостиных и панорамных окон'],
      uz: ['TREND, MILLA, PRINT, KORD, CHINA seriyalari', 'Kunduzgi yorug‘likni yumshoq tarqatadi', 'Mehmonxona va panoramali oynalar uchun'],
    },
  },
  {
    id: 'roller',
    index: '03',
    title: { ru: 'Рулонные шторы «Ролло» (Ролла)', uz: 'Rulonli pardalar «Rollo» (Rolla)' },
    subtitle: {
      ru: 'Цельное полотно от легкой светорассеивающей ткани Screen до 100% затемнения Blackout.',
      uz: 'Yengil yorug‘lik o‘tkazuvchi Screen matodan 100% qorong‘ilashtiruvchi Blackout gacha yaxlit mato.',
    },
    lightTransmission: '0–45%',
    widthRange: '450 – 2800 mm',
    pricePerSqmUzs: 130000,
    priceLabel: { ru: 'от 130 000 UZS', uz: '130 000 UZS dan' },
    warrantyMonths: 24,
    image: '/images/system-roller.jpg',
    specs: {
      ru: ['Коллекции RAIN, ALFA, STAR, CUBA, BLACKOUT', 'Термо- и солнцезащита помещения', 'Бесшумный цепочный механизм'],
      uz: ['RAIN, ALFA, STAR, CUBA, BLACKOUT to‘plamlari', 'Issiqlik va quyoshdan himoya', 'Shovqinsiz zanjirli mexanizm'],
    },
  },
  {
    id: 'plisse',
    index: '04',
    title: { ru: 'Жалюзи «Плиссе» и Honeycomb', uz: '«Plisse» va Honeycomb jalyuzilar' },
    subtitle: {
      ru: 'Гофрированная система на сложные, откидные, мансардные и арочные окна с открытием в обе стороны.',
      uz: 'Murakkab, ochiladigan, mansard va arka oynalar uchun ikki tomonga ochiladigan gofr tizimi.',
    },
    lightTransmission: '5–60%',
    widthRange: '350 – 1800 mm',
    pricePerSqmUzs: 100000,
    priceLabel: { ru: 'от 100 000 UZS (до 0,5 м²)', uz: '100 000 UZS dan (0,5 m² gacha)' },
    warrantyMonths: 24,
    image: '/images/system-plisse.jpg',
    specs: {
      ru: ['Коллекции LORES, MESH, DIMOUT, HONEYCOMB', 'Фиксация в любой точке высоты', 'Расчет по таблице (до 0,5 м² / до 1 м²)'],
      uz: ['LORES, MESH, DIMOUT, HONEYCOMB', 'Istalgan balandlikda qotirish', 'Jadval bo‘yicha hisoblash (0,5 / 1 m² gacha)'],
    },
  },
  {
    id: 'double',
    index: '05',
    title: { ru: 'Рулонные шторы «Дабл» (Double)', uz: 'Rulonli pardalar «Dabl» (Double)' },
    subtitle: {
      ru: 'Двойная система на одном кронштейне: дневная полупрозрачная ткань Screen + ночной Blackout.',
      uz: 'Bitta kronshteynda ikkita mato: kunduzgi yarim shaffof Screen + tungi zich Blackout.',
    },
    lightTransmission: '0–65%',
    widthRange: '500 – 2600 mm',
    pricePerSqmUzs: 250000,
    priceLabel: { ru: 'от 250 000 UZS', uz: '250 000 UZS dan' },
    warrantyMonths: 24,
    image: '/images/system-double.jpg',
    specs: {
      ru: ['Два независимых вала в одной системе', 'Заменяет дневной тюль и плотную штору', 'Доступны римские механизмы SNJ'],
      uz: ['Bitta tizimda ikkita mustaqil val', 'Kunduzgi tyul va qalin pardani almashtiradi', 'SNJ rim mexanizmlari ham mavjud'],
    },
  },
  {
    id: 'photoprint',
    index: '06',
    title: { ru: 'Фотошторы и шторы с фотонанесением', uz: 'Fotopardalar va fotobosma tizimlar' },
    subtitle: {
      ru: 'Стойкая интерьерная фотопечать на рулонных шторах: панорамы, детская графика, фирменные логотипы.',
      uz: 'Rulonli pardalarga chidamli interyer fotobosmasi: manzaralar, bolalar surati, kompaniya logotipi.',
    },
    lightTransmission: '0–35%',
    widthRange: '500 – 2600 mm',
    pricePerSqmUzs: 0,
    priceLabel: { ru: 'По макету и размерам', uz: 'Maket va o‘lcham bo‘yicha' },
    warrantyMonths: 24,
    image: '/images/system-photoprint.jpg',
    specs: {
      ru: ['Печать по вашему фото или каталогу макетов', 'Экологичные УФ-чернила без запаха', 'Помощь дизайнера в подборе изображения'],
      uz: ['Sizning rasmingiz yoki katalog bo‘yicha bosma', 'Hidsiz ekologik UB-bo‘yoqlar', 'Dizayner yordamida rasm tanlash'],
    },
  },
  {
    id: 'cassette',
    index: '07',
    title: { ru: 'Кассетные жалюзи', uz: 'Kassetali jalyuzilar' },
    subtitle: {
      ru: 'Компактный короб закрывает вал, а боковые направляющие плотно удерживают ткань у стекла без просветов.',
      uz: 'Ixcham quti valni yopadi, yon yo‘naltiruvchilar esa matoni oynaga zich ushlab yorug‘lik tirqishini yo‘qotadi.',
    },
    lightTransmission: '0–75%',
    widthRange: '350 – 1600 mm',
    pricePerSqmUzs: 220000,
    priceLabel: { ru: 'от 220 000 UZS', uz: '220 000 UZS dan' },
    warrantyMonths: 24,
    image: '/images/system-cassette.jpg',
    specs: {
      ru: ['С тканями Комбо (220–250 тыс.) и Ролло (230 тыс.)', 'Монтаж на каждую створку окна', 'Не провисают при откидывании створки'],
      uz: ['Kombo (220–250 ming) va Rollo (230 ming) matolari', 'Har bir deraza tabaqasiga o‘rnatiladi', 'Deraza qiyalanganda osilib qolmaydi'],
    },
  },
  {
    id: 'mini',
    index: '08',
    title: { ru: 'Мини-жалюзи (на створку)', uz: 'Mini-jalyuzilar (tabaqaga)' },
    subtitle: {
      ru: 'Облегченная открытая система с боковой леской для установки прямо на раму с минимальным вылетом.',
      uz: 'Yon tortma ipli yengil ochiq tizim — to‘g‘ridan-to‘g‘ri deraza romiga ixcham o‘rnatish uchun.',
    },
    lightTransmission: '0–75%',
    widthRange: '350 – 1500 mm',
    pricePerSqmUzs: 130000,
    priceLabel: { ru: 'от 130 000 UZS', uz: '130 000 UZS dan' },
    warrantyMonths: 18,
    image: '/images/system-mini.jpg',
    specs: {
      ru: ['С тканями Комбо (от 130 тыс.) и Ролло (160 тыс.)', 'Установка без повреждения профиля', 'Свободный подоконник и легкий ход'],
      uz: ['Kombo (130 mingdan) va Rollo (160 ming) matolari', 'Profilga zarar yetkazmasdan o‘rnatish', 'Tokcha bo‘sh qoladi'],
    },
  },
  {
    id: 'horizontal',
    index: '09',
    title: { ru: 'Горизонтальные жалюзи', uz: 'Gorizontal jalyuzilar' },
    subtitle: {
      ru: 'Алюминиевые и деревянные ламели 25/50 мм для кабинетов, кухонь, лоджий и современных интерьеров.',
      uz: 'Kabinet, oshxona, lodjiya va zamonaviy interyerlar uchun 25/50 mm alyuminiy va yog‘och lamellar.',
    },
    lightTransmission: '5–85%',
    widthRange: '350 – 2200 mm',
    pricePerSqmUzs: 165000,
    priceLabel: { ru: 'от 165 000 UZS', uz: '165 000 UZS dan' },
    warrantyMonths: 18,
    image: '/images/system-horizontal.jpg',
    specs: {
      ru: ['Устойчивость к влаге и перепадам t°', 'Поворот ламелей на 180°', 'Легкая сухая и влажная очистка'],
      uz: ['Namlik va harorat o‘zgarishiga chidamli', 'Lamellarni 180° burish', 'Quruq va nam tozalashga qulay'],
    },
  },
  {
    id: 'vertical',
    index: '10',
    title: { ru: 'Вертикальные жалюзи', uz: 'Vertikal jalyuzilar' },
    subtitle: {
      ru: 'Практичное решение для панорамных окон, офисов и зонирования больших помещений.',
      uz: 'Panoramali derazalar, ofislar va katta xonalarni bo‘lish uchun amaliy yechim.',
    },
    lightTransmission: '10–80%',
    widthRange: '600 – 4000 mm',
    pricePerSqmUzs: 140000,
    priceLabel: { ru: 'от 140 000 UZS', uz: '140 000 UZS dan' },
    warrantyMonths: 18,
    image: '/images/system-vertical.jpg',
    specs: {
      ru: ['Ширина ламели 89 мм и 127 мм', 'Сдвиг от центра или к краю', 'Пылеотталкивающая ткань'],
      uz: ['89 mm va 127 mm lamel kengligi', 'Markazdan yoki chetga surish', 'Chang qaytarmaydigan mato'],
    },
  },
];

export const PRODUCT_LABELS: Record<ProductInterest, { ru: string; uz: string }> = {
  combo: { ru: 'Рулонные шторы «Комбо» (День-Ночь)', uz: 'Rulonli pardalar «Kombo» (Kun-Tun)' },
  tulle: { ru: 'Тюлевые жалюзи (День-Ночь)', uz: 'Tyul jalyuzilar (Kun-Tun)' },
  roller: { ru: 'Рулонные шторы «Ролло» (Ролла)', uz: 'Rulonli pardalar «Rollo» (Rolla)' },
  plisse: { ru: 'Жалюзи «Плиссе» / Honeycomb', uz: '«Plisse» / Honeycomb jalyuzilar' },
  double: { ru: 'Рулонные шторы «Дабл» (Double)', uz: 'Rulonli pardalar «Dabl» (Double)' },
  photoprint: { ru: 'Фотошторы с фотонанесением', uz: 'Fotopardalar (fotobosma)' },
  cassette: { ru: 'Кассетные жалюзи', uz: 'Kassetali jalyuzilar' },
  mini: { ru: 'Мини-жалюзи (на створку)', uz: 'Mini-jalyuzilar (tabaqaga)' },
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
