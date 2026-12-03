'use client';

import gsap from 'gsap';
import {
  ArrowRight,
  Calculator,
  CalendarCheck,
  Check,
  ClipboardList,
  Clock,
  Moon,
  Send,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { BookingStatus, ClientLanguage } from '@/db/schema';
import type { CatalogSystemDTO } from '@/lib/catalog';
import {
  DISTRICT_LABELS,
  formatDateDots,
  formatDateShort,
  formatUzs,
  PRODUCT_LABELS,
  STATUS_LABELS,
  TASHKENT_DISTRICTS,
} from '@/lib/constants';
import type { DaySlotsResult } from '@/lib/slots';

interface TelegramWebAppInstance {
  ready: () => void;
  expand: () => void;
  close: () => void;
  initData: string;
  colorScheme?: 'light' | 'dark';
  initDataUnsafe?: {
    user?: {
      id: number;
      first_name?: string;
      last_name?: string;
      username?: string;
      language_code?: string;
    };
  };
  HapticFeedback?: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy') => void;
    notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
  };
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebAppInstance;
    };
  }
}

interface MiniAppBookingItem {
  id: number;
  visitDate: string;
  timeSlot: string;
  district: string;
  address: string;
  productInterest: string;
  productTitle: { ru: string; uz: string } | null;
  status: BookingStatus;
  clientNote: string | null;
}

interface MiniAppClientProps {
  initialDays: DaySlotsResult[];
  initialNearest: { date: string; timeSlot: string } | null;
  initialCatalogSystems: CatalogSystemDTO[];
  initialTab: 'book' | 'bookings' | 'calc';
  botUsername: string;
}

export function MiniAppClient({
  initialDays,
  initialNearest,
  initialCatalogSystems,
  initialTab,
  botUsername,
}: MiniAppClientProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<'book' | 'bookings' | 'calc'>(initialTab);
  const [lang, setLang] = useState<ClientLanguage>('ru');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [initData, setInitData] = useState('');
  const [insideTelegram, setInsideTelegram] = useState(false);

  const [days, setDays] = useState<DaySlotsResult[]>(initialDays);
  const [nearest, setNearest] = useState(initialNearest);

  const firstOpenDay =
    initialDays.find((d) => !d.isDayClosed && d.slots.some((s) => s.isAvailable))?.date ||
    initialDays[0]?.date ||
    '';

  const [selectedDate, setSelectedDate] = useState<string>(firstOpenDay);
  const [selectedSlot, setSelectedSlot] = useState<string>(() => {
    const dayObj = initialDays.find((d) => d.date === firstOpenDay);
    return dayObj?.slots.find((s) => s.isAvailable)?.timeSlot || '';
  });
  const [productInterest, setProductInterest] = useState<string>(
    initialCatalogSystems[0]?.id || 'combo'
  );
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [district, setDistrict] = useState<(typeof TASHKENT_DISTRICTS)[number]>('Mirzo Ulugbek');
  const [address, setAddress] = useState('');
  const [clientNote, setClientNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdTicket, setCreatedTicket] = useState<{
    bookingId: number;
    visitDate: string;
    timeSlot: string;
    telegramLinked: boolean;
  } | null>(null);

  // My bookings state
  const [myBookings, setMyBookings] = useState<MiniAppBookingItem[]>([]);
  const [loadingMe, setLoadingMe] = useState(false);
  const [tgVerified, setTgVerified] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<number | null>(null);

  // Calculator + Light control state
  const [openPercent, setOpenPercent] = useState<number>(60);
  const [calcSystemId, setCalcSystemId] = useState<string>(
    initialCatalogSystems[0]?.id || 'combo'
  );
  const [calcWidthCm, setCalcWidthCm] = useState('160');
  const [calcHeightCm, setCalcHeightCm] = useState('180');
  const [calcQty, setCalcQty] = useState('1');

  const fetchMyProfile = useCallback(async (rawInitData: string) => {
    if (!rawInitData) return;
    setLoadingMe(true);
    try {
      const res = await fetch('/api/telegram/miniapp/me', {
        headers: { 'x-telegram-init-data': rawInitData },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        verified: boolean;
        client?: {
          fullName: string;
          phone: string;
          language: ClientLanguage;
          defaultDistrict: string | null;
          defaultAddress: string | null;
        } | null;
        bookings?: MiniAppBookingItem[];
      };
      setTgVerified(data.verified);
      if (data.client) {
        setFullName((prev) => prev || data.client!.fullName);
        setPhone((prev) => (prev === '+998 ' ? data.client!.phone : prev));
        if (
          data.client.defaultDistrict &&
          TASHKENT_DISTRICTS.includes(
            data.client.defaultDistrict as (typeof TASHKENT_DISTRICTS)[number]
          )
        ) {
          setDistrict(data.client.defaultDistrict as (typeof TASHKENT_DISTRICTS)[number]);
        }
        if (data.client.defaultAddress) {
          setAddress((prev) => prev || data.client!.defaultAddress || '');
        }
        setLang(data.client.language);
      }
      if (data.bookings) {
        setMyBookings(data.bookings);
      }
    } finally {
      setLoadingMe(false);
    }
  }, []);

  // Initialize Telegram WebApp SDK + theme + prefill
  useEffect(() => {
    const wa = window.Telegram?.WebApp;
    if (wa) {
      wa.ready();
      wa.expand();
      wa.setHeaderColor?.('#0B0E14');
      if (wa.initData) {
        setInitData(wa.initData);
        setInsideTelegram(true);
        fetchMyProfile(wa.initData);
      }
      const userLang = wa.initDataUnsafe?.user?.language_code;
      if (userLang?.toLowerCase().startsWith('uz')) {
        setLang('uz');
      }
      const uName = [
        wa.initDataUnsafe?.user?.first_name,
        wa.initDataUnsafe?.user?.last_name,
      ]
        .filter(Boolean)
        .join(' ')
        .trim();
      if (uName) {
        setFullName((prev) => prev || uName);
      }
      if (wa.colorScheme === 'dark') {
        setTheme('dark');
        document.documentElement.dataset.theme = 'dark';
      } else {
        setTheme('light');
        document.documentElement.dataset.theme = 'light';
      }
    }
  }, [fetchMyProfile]);

  // Crisp entrance animation
  useEffect(() => {
    if (!rootRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.from('.ma-enter', {
        opacity: 0,
        y: 14,
        duration: 0.42,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, rootRef);
    return () => ctx.revert();
  }, [tab]);

  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.dataset.theme = next;
  }

  async function refreshSlots(focusDate?: string) {
    try {
      const res = await fetch('/api/public/slots?days=14');
      if (!res.ok) return;
      const data = (await res.json()) as {
        days: DaySlotsResult[];
        nearest: { date: string; timeSlot: string } | null;
      };
      setDays(data.days);
      setNearest(data.nearest);
      if (focusDate) {
        const target = data.days.find((d) => d.date === focusDate);
        const firstOpen = target?.slots.find((s) => s.isAvailable)?.timeSlot || '';
        setSelectedSlot(firstOpen);
      }
    } catch {
      // ignore transient
    }
  }

  function handleSelectDate(dateStr: string) {
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
    setSelectedDate(dateStr);
    const dayObj = days.find((d) => d.date === dateStr);
    setSelectedSlot(dayObj?.slots.find((s) => s.isAvailable)?.timeSlot || '');
    setCreatedTicket(null);
    setSubmitError(null);
  }

  async function handleSubmitBooking(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!selectedDate || !selectedSlot) {
      setSubmitError(
        lang === 'uz'
          ? "Bo'sh sana va vaqtni tanlang."
          : 'Выберите свободную дату и временной слот.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/telegram/miniapp/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(initData ? { 'x-telegram-init-data': initData } : {}),
        },
        body: JSON.stringify({
          initData,
          fullName,
          phone,
          language: lang,
          district,
          address,
          visitDate: selectedDate,
          timeSlot: selectedSlot,
          productInterest,
          clientNote: clientNote || null,
        }),
      });
      const data = (await res.json()) as {
        bookingId?: number;
        visitDate?: string;
        timeSlot?: string;
        telegramLinked?: boolean;
        error?: string;
      };

      if (!res.ok || !data.bookingId) {
        window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('error');
        setSubmitError(
          data.error ||
            (lang === 'uz' ? 'Yozilishda xatolik yuz berdi' : 'Не удалось оформить заявку')
        );
        await refreshSlots(selectedDate);
        return;
      }

      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
      setCreatedTicket({
        bookingId: data.bookingId,
        visitDate: data.visitDate || selectedDate,
        timeSlot: data.timeSlot || selectedSlot,
        telegramLinked: Boolean(data.telegramLinked),
      });
      setClientNote('');
      await Promise.all([
        refreshSlots(selectedDate),
        initData ? fetchMyProfile(initData) : Promise.resolve(),
      ]);
    } catch {
      setSubmitError(
        lang === 'uz' ? 'Server bilan aloqa uzildi' : 'Ошибка соединения с сервером'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleBookingAction(
    bookingId: number,
    action: 'confirm' | 'reschedule' | 'cancel'
  ) {
    if (!initData) return;
    setActionBusyId(bookingId);
    try {
      const res = await fetch('/api/telegram/miniapp/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData, bookingId, action }),
      });
      if (res.ok) {
        window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
        await fetchMyProfile(initData);
      }
    } finally {
      setActionBusyId(null);
    }
  }

  const currentDayData = days.find((d) => d.date === selectedDate);
  const selectedCalcSys =
    initialCatalogSystems.find((s) => s.id === calcSystemId) || initialCatalogSystems[0];
  const parsedW = Math.max(20, Math.min(500, Number(calcWidthCm) || 0));
  const parsedH = Math.max(20, Math.min(500, Number(calcHeightCm) || 0));
  const parsedQty = Math.max(1, Math.min(50, Math.round(Number(calcQty) || 1)));
  const unitAreaSqm = Math.max(1, Number(((parsedW / 100) * (parsedH / 100)).toFixed(2)));
  const totalAreaSqm = Number((unitAreaSqm * parsedQty).toFixed(2));
  const estimatedTotalUzs =
    selectedCalcSys && selectedCalcSys.pricePerSqmUzs > 0
      ? Math.round(totalAreaSqm * selectedCalcSys.pricePerSqmUzs)
      : 0;

  const slatDarkness = Math.max(0.06, Math.min(0.84, (100 - openPercent) * 0.0082));
  const slatShiftPx = Math.round(((100 - openPercent) / 100) * 14);
  const ambientDim = Math.max(0, (100 - openPercent) * 0.0042);

  return (
    <div
      ref={rootRef}
      className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-24"
    >
      {/* Top Black Architectural Header */}
      <header className="sticky top-0 z-40 bg-[#0B0E14] text-[#FFFFFF] border-b border-[#232D3D]">
        <div className="max-w-[540px] mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/logo-dark.png"
              alt="COMBO.UZ"
              className="h-7 w-auto object-contain"
            />
            <span className="font-mono-tabular text-[10px] tracking-[0.08em] text-[#2CE3F6] uppercase border-l border-[#232D3D] pl-2.5">
              MINI APP
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="w-8 h-8 flex items-center justify-center border border-[#232D3D] bg-[#11161F] text-[#FFFFFF] rounded-[2px] cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-[#2CE3F6]" strokeWidth={1.5} />
              ) : (
                <Moon className="w-3.5 h-3.5 text-[#94A3B8]" strokeWidth={1.5} />
              )}
            </button>
            <div className="flex border border-[#232D3D] bg-[#11161F] rounded-[2px] text-[11px] font-mono-tabular">
              <button
                type="button"
                onClick={() => setLang('ru')}
                className={`px-2 h-8 cursor-pointer ${
                  lang === 'ru' ? 'text-[#2CE3F6] font-semibold' : 'text-[#94A3B8]'
                }`}
              >
                RU
              </button>
              <button
                type="button"
                onClick={() => setLang('uz')}
                className={`px-2 h-8 border-l border-[#232D3D] cursor-pointer ${
                  lang === 'uz' ? 'text-[#2CE3F6] font-semibold' : 'text-[#94A3B8]'
                }`}
              >
                UZ
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[540px] mx-auto px-4 pt-4 space-y-4">
        {/* Nearest Free Visit Bar */}
        <div className="ma-enter px-3.5 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex items-center justify-between gap-2 text-[12px]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-[var(--accent-logo)] inline-block shrink-0" />
            <span className="text-[var(--text-secondary)]">
              {lang === 'uz' ? 'Eng yaqin o‘lchov:' : 'Ближайший замер:'}
            </span>
          </div>
          <span className="font-mono-tabular font-semibold text-[var(--accent-brand)]">
            {nearest
              ? `${formatDateShort(nearest.date, lang)} · ${nearest.timeSlot.replace('-', '–')}`
              : '14 дней'}
          </span>
        </div>

        {/* TAB 1: BOOK MEASUREMENT */}
        {tab === 'book' && (
          <div className="space-y-4">
            {createdTicket ? (
              <div className="ma-enter p-5 bg-[var(--bg-surface)] border border-[var(--status-success)] space-y-4">
                <div className="inline-flex items-center gap-2 text-[var(--status-success)] text-[14px] font-semibold">
                  <Check className="w-4 h-4" strokeWidth={2} />
                  <span>
                    {lang === 'uz'
                      ? `Ariza #${createdTicket.bookingId} qabul qilindi`
                      : `Заявка #${createdTicket.bookingId} принята`}
                  </span>
                </div>

                <div className="p-3.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] font-mono-tabular text-[15px] font-semibold">
                  {formatDateDots(createdTicket.visitDate)} ·{' '}
                  {createdTicket.timeSlot.replace('-', '–')}
                </div>

                <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                  {createdTicket.telegramLinked
                    ? lang === 'uz'
                      ? 'Tasdiq xabari Telegram chatingizga yuborildi. Tashrif holati o‘zgarganda ham shu yerda xabar olasiz.'
                      : 'Уведомление уже отправлено в ваш чат с ботом. Все изменения статуса и напоминания о визите будут приходить в Telegram.'
                    : lang === 'uz'
                      ? 'Telegram xabarnomalarini yoqish uchun botga o‘ting.'
                      : 'Откройте чат с ботом, чтобы получать мгновенные уведомления о вашей заявке.'}
                </p>

                <div className="grid grid-cols-1 gap-2.5">
                  {insideTelegram && (
                    <button
                      type="button"
                      onClick={() => {
                        setTab('bookings');
                        setCreatedTicket(null);
                      }}
                      className="btn-tactile w-full h-11 bg-[var(--accent-brand)] text-[#FFFFFF] text-[13px] font-medium rounded-[2px] cursor-pointer"
                    >
                      {lang === 'uz' ? 'Mening arizalarimni ochish' : 'Перейти в «Мои заявки»'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setCreatedTicket(null)}
                    className="btn-tactile w-full h-10 border border-[var(--border-strong)] text-[13px] font-medium rounded-[2px] cursor-pointer"
                  >
                    {lang === 'uz' ? 'Yana ariza yaratish' : 'Создать ещё одну запись'}
                  </button>
                  {insideTelegram && (
                    <button
                      type="button"
                      onClick={() => window.Telegram?.WebApp?.close()}
                      className="w-full h-9 text-[12px] text-[var(--text-secondary)] cursor-pointer"
                    >
                      {lang === 'uz' ? 'Mini Appni yopish' : 'Закрыть Mini App'}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitBooking} className="space-y-4">
                {/* Step 1: System Horizontal Strip */}
                <section className="ma-enter bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[var(--accent-brand)] font-semibold">
                      01 // {lang === 'uz' ? 'TIZIMNI TANLANG' : 'ВЫБЕРИТЕ СИСТЕМУ'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTab('calc')}
                      className="text-[11px] text-[var(--accent-brand)] underline cursor-pointer"
                    >
                      {lang === 'uz' ? 'Kalkulyator' : 'Калькулятор'}
                    </button>
                  </div>

                  <div className="flex gap-2.5 overflow-x-auto pb-1 snap-x">
                    {initialCatalogSystems.map((sys) => {
                      const active = productInterest === sys.id;
                      return (
                        <button
                          key={sys.id}
                          type="button"
                          onClick={() => {
                            window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
                            setProductInterest(sys.id);
                          }}
                          className={`snap-start shrink-0 w-[168px] text-left border rounded-[2px] overflow-hidden transition-colors cursor-pointer ${
                            active
                              ? 'border-[var(--accent-logo)] bg-[#0B0E14] text-[#FFFFFF]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="h-24 overflow-hidden">
                            <img
                              src={sys.image}
                              alt={sys.title[lang]}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="p-2.5 space-y-1">
                            <div className="text-[12px] font-semibold leading-tight line-clamp-2">
                              {sys.title[lang]}
                            </div>
                            <div
                              className={`font-mono-tabular text-[10px] ${
                                active ? 'text-[#2CE3F6]' : 'text-[var(--text-secondary)]'
                              }`}
                            >
                              {sys.lightTransmission} ·{' '}
                              {sys.priceLabel
                                ? sys.priceLabel[lang]
                                : `от ${formatUzs(sys.pricePerSqmUzs)}`}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setProductInterest('consultation')}
                      className={`snap-start shrink-0 w-[150px] p-3 text-left border rounded-[2px] flex flex-col justify-between cursor-pointer ${
                        productInterest === 'consultation'
                          ? 'border-[var(--accent-logo)] bg-[#0B0E14] text-[#FFFFFF]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                      }`}
                    >
                      <SlidersHorizontal className="w-5 h-5 text-[var(--accent-brand)]" />
                      <div>
                        <div className="text-[12px] font-semibold">
                          {PRODUCT_LABELS.consultation[lang]}
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)] mt-1">
                          {lang === 'uz' ? 'Barcha namunalar' : 'Все образцы с собой'}
                        </div>
                      </div>
                    </button>
                  </div>
                </section>

                {/* Step 2: Date & Time Slots */}
                <section className="ma-enter bg-[#0B0E14] text-[#FFFFFF] border border-[#232D3D] p-4 space-y-3.5">
                  <div className="font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[#2CE3F6] font-semibold">
                    02 // {lang === 'uz' ? 'SANA VA VAQT' : 'ДАТА И ВРЕМЯ ЗАМЕРА'}
                  </div>

                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {days.slice(0, 14).map((d) => {
                      const active = selectedDate === d.date;
                      return (
                        <button
                          key={d.date}
                          type="button"
                          onClick={() => handleSelectDate(d.date)}
                          className={`shrink-0 px-3 py-2 border rounded-[2px] text-left cursor-pointer ${
                            active
                              ? 'bg-[#14A9CE] text-[#0B0E14] border-[#2CE3F6]'
                              : 'bg-[#11161F] text-[#FFFFFF] border-[#232D3D]'
                          }`}
                        >
                          <div className="font-mono-tabular text-[12px] font-semibold">
                            {formatDateShort(d.date, lang)}
                          </div>
                          <div
                            className={`font-mono-tabular text-[10px] ${
                              active ? 'text-[#0B0E14] font-semibold' : 'text-[#2CE3F6]'
                            }`}
                          >
                            {lang === 'uz' ? 'Bo‘sh' : 'Свободно'}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {(currentDayData?.slots || []).map((slot) => {
                      const active = selectedSlot === slot.timeSlot;
                      return (
                        <button
                          key={slot.timeSlot}
                          type="button"
                          onClick={() => {
                            window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
                            setSelectedSlot(slot.timeSlot);
                          }}
                          className={`h-10 px-3 border rounded-[2px] flex items-center justify-between font-mono-tabular text-[12px] cursor-pointer ${
                            active
                              ? 'bg-[#2CE3F6] text-[#0B0E14] border-[#2CE3F6] font-semibold'
                              : 'bg-[#11161F] text-[#FFFFFF] border-[#232D3D]'
                          }`}
                        >
                          <span>{slot.timeSlot.replace('-', '–')}</span>
                          <span className="text-[10px]">
                            {lang === 'uz' ? 'Bo‘sh' : 'Своб.'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Step 3: Contact Details */}
                <section className="ma-enter bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3">
                  <div className="font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[var(--accent-brand)] font-semibold">
                    03 // {lang === 'uz' ? 'KONTAKTLAR VA MANZIL' : 'КОНТАКТЫ И АДРЕС'}
                  </div>

                  {submitError && (
                    <div className="p-2.5 border border-[var(--status-danger)] text-[var(--status-danger)] text-[12px]">
                      {submitError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                        {lang === 'uz' ? 'Ismingiz' : 'Ваше имя'}
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={lang === 'uz' ? 'Alisher' : 'Алишер'}
                        className="w-full h-10 px-3 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[2px] text-[14px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                        {lang === 'uz' ? 'Telefon' : 'Телефон'}
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full h-10 px-3 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[2px] font-mono-tabular text-[14px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                      {lang === 'uz' ? 'Tuman' : 'Район Ташкента'}
                    </label>
                    <select
                      value={district}
                      onChange={(e) =>
                        setDistrict(e.target.value as (typeof TASHKENT_DISTRICTS)[number])
                      }
                      className="w-full h-10 px-3 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[2px] text-[14px]"
                    >
                      {TASHKENT_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {DISTRICT_LABELS[d][lang]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                      {lang === 'uz' ? 'Aniq manzil' : 'Улица, дом, ориентир'}
                    </label>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder={
                        lang === 'uz' ? "Oltintepa ko'chasi, 14" : 'ул. Олтинтепа, 14'
                      }
                      className="w-full h-10 px-3 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[2px] text-[14px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                      {lang === 'uz' ? 'Izoh (ixtiyoriy)' : 'Комментарий (необязательно)'}
                    </label>
                    <input
                      type="text"
                      value={clientNote}
                      onChange={(e) => setClientNote(e.target.value)}
                      placeholder={lang === 'uz' ? '3 ta oyna' : 'Например: 3 окна'}
                      className="w-full h-10 px-3 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[2px] text-[14px]"
                    />
                  </div>

                  <div className="p-3 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[2px] text-[11px] leading-relaxed space-y-0.5">
                    <div className="text-[var(--status-success)] font-semibold">
                      {lang === 'uz'
                        ? 'Buyurtmada — bepul o‘lchov, o‘rnatish va dizayner yordami.'
                        : 'Бесплатный замер, установка и помощь дизайнера при заказе.'}
                    </div>
                    <div className="text-[var(--text-secondary)]">
                      {lang === 'uz'
                        ? 'Buyurtma bo‘lmasa mutaxassis tashrifi xizmati — 100 000 UZS.'
                        : 'При отсутствии заказа услуги выезда специалиста — 100 000 UZS.'}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !selectedSlot}
                    className="btn-tactile w-full h-12 bg-[var(--accent-brand)] text-[#FFFFFF] text-[14px] font-semibold rounded-[2px] disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                  >
                    <CalendarCheck className="w-4 h-4" strokeWidth={1.5} />
                    {submitting
                      ? lang === 'uz'
                        ? 'Yozilmoqda...'
                        : 'Оформление...'
                      : lang === 'uz'
                        ? 'O‘lchovchini chaqirish'
                        : 'Вызвать замерщика с каталогами'}
                  </button>
                </section>
              </form>
            )}
          </div>
        )}

        {/* TAB 2: MY BOOKINGS */}
        {tab === 'bookings' && (
          <div className="space-y-3">
            <div className="ma-enter bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4">
              <div className="font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[var(--accent-brand)]">
                MY BOOKINGS // TELEGRAM
              </div>
              <h2 className="text-[18px] font-semibold mt-0.5">
                {lang === 'uz' ? 'Mening arizalarim' : 'Мои заявки на замер'}
              </h2>
              <p className="text-[12px] text-[var(--text-secondary)] mt-1">
                {lang === 'uz'
                  ? 'Barcha o‘zgarishlar va eslatmalar Telegram bot orqali keladi.'
                  : 'Уведомления о подтверждении, переносах и выезде приходят в чат с ботом.'}
              </p>
            </div>

            {!insideTelegram && !tgVerified ? (
              <div className="ma-enter bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-3 text-center">
                <p className="text-[13px] text-[var(--text-secondary)]">
                  {lang === 'uz'
                    ? 'Arizalaringizni ko‘rish uchun Mini Appni Telegram bot ichida oching.'
                    : 'Чтобы просматривать свои заявки и управлять визитами, откройте Mini App внутри Telegram-бота.'}
                </p>
                <a
                  href={`https://t.me/${botUsername}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-tactile inline-flex items-center justify-center gap-2 h-10 px-5 bg-[var(--accent-brand)] text-[#FFFFFF] text-[13px] font-medium rounded-[2px]"
                >
                  <Send className="w-3.5 h-3.5" />@{botUsername}
                </a>
              </div>
            ) : loadingMe ? (
              <div className="p-6 bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[13px] text-[var(--text-secondary)]">
                {lang === 'uz' ? 'Yuklanmoqda...' : 'Загрузка заявок...'}
              </div>
            ) : myBookings.length === 0 ? (
              <div className="ma-enter p-6 bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-center space-y-3">
                <p className="text-[13px] text-[var(--text-secondary)]">
                  {lang === 'uz'
                    ? 'Sizda hozircha arizalar yo‘q.'
                    : 'У вас пока нет активных или прошлых заявок.'}
                </p>
                <button
                  type="button"
                  onClick={() => setTab('book')}
                  className="btn-tactile h-9 px-4 bg-[var(--accent-brand)] text-[#FFFFFF] text-[13px] font-medium rounded-[2px] cursor-pointer"
                >
                  {lang === 'uz' ? 'O‘lchovga yozilish' : 'Записаться на замер'}
                </button>
              </div>
            ) : (
              myBookings.map((b) => {
                const isActionable = !['INSTALLED', 'CANCELED'].includes(b.status);
                const statusLabel = STATUS_LABELS[b.status]?.[lang] || b.status;
                const prodName =
                  b.productTitle?.[lang] ||
                  PRODUCT_LABELS[b.productInterest as keyof typeof PRODUCT_LABELS]?.[lang] ||
                  b.productInterest;

                return (
                  <div
                    key={b.id}
                    className="ma-enter bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tabular text-[14px] font-semibold">
                        #{b.id}
                      </span>
                      <span className="px-2 py-0.5 text-[11px] font-medium border border-[var(--border-strong)] rounded-[2px]">
                        {statusLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 font-mono-tabular text-[13px] text-[var(--accent-brand)] font-semibold">
                      <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>
                        {formatDateDots(b.visitDate)} · {b.timeSlot.replace('-', '–')}
                      </span>
                    </div>

                    <div className="text-[13px] space-y-0.5">
                      <div className="font-medium">{prodName}</div>
                      <div className="text-[var(--text-secondary)] text-[12px]">
                        {DISTRICT_LABELS[b.district as keyof typeof DISTRICT_LABELS]?.[lang] ||
                          b.district}
                        {' · '}
                        {b.address}
                      </div>
                    </div>

                    {isActionable && (
                      <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-[var(--border-hairline)]">
                        <button
                          type="button"
                          disabled={actionBusyId === b.id}
                          onClick={() => handleBookingAction(b.id, 'confirm')}
                          className="h-8 text-[11px] font-medium bg-[var(--bg-canvas)] border border-[var(--border-hairline)] hover:border-[var(--status-success)] text-[var(--status-success)] rounded-[2px] cursor-pointer"
                        >
                          {lang === 'uz' ? 'Tasdiqlash' : 'Подтвердить'}
                        </button>
                        <button
                          type="button"
                          disabled={actionBusyId === b.id}
                          onClick={() => handleBookingAction(b.id, 'reschedule')}
                          className="h-8 text-[11px] font-medium bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[2px] cursor-pointer"
                        >
                          {lang === 'uz' ? 'Ko‘chirish' : 'Перенос'}
                        </button>
                        <button
                          type="button"
                          disabled={actionBusyId === b.id}
                          onClick={() => handleBookingAction(b.id, 'cancel')}
                          className="h-8 text-[11px] font-medium bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--status-danger)] rounded-[2px] cursor-pointer"
                        >
                          {lang === 'uz' ? 'Bekor qilish' : 'Отменить'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: DAY-NIGHT OPTICAL SIMULATOR + CALCULATOR */}
        {tab === 'calc' && (
          <div className="space-y-4">
            <div className="ma-enter border border-[var(--border-hairline)] bg-[#0B0E14] text-[#FFFFFF] overflow-hidden">
              <div className="relative h-48 overflow-hidden">
                <img
                  src="/images/hero-combo.jpg"
                  alt="COMBO.UZ Day-Night"
                  className="w-full h-full object-cover"
                  style={{ filter: `brightness(${(1 - ambientDim).toFixed(2)})` }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    opacity: openPercent >= 95 ? 0 : 1,
                    backgroundImage: `repeating-linear-gradient(to bottom, rgba(11,14,20,${slatDarkness.toFixed(2)}) 0px, rgba(11,14,20,${slatDarkness.toFixed(2)}) 14px, transparent 14px, transparent ${14 + slatShiftPx}px)`,
                  }}
                />
              </div>
              <div className="p-3.5 space-y-2 border-t border-[#232D3D]">
                <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                  <span className="text-[#2CE3F6]">
                    {lang === 'uz' ? 'YORUG‘LIK NAZORATI' : 'КОНТРОЛЬ СВЕТА ДЕНЬ-НОЧЬ'}
                  </span>
                  <span>{openPercent}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={openPercent}
                  onChange={(e) => setOpenPercent(Number(e.target.value))}
                  className="w-full accent-[#2CE3F6] cursor-pointer"
                />
              </div>
            </div>

            <div className="ma-enter bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3">
              <div className="font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[var(--accent-brand)] font-semibold">
                CALC // {lang === 'uz' ? 'NARXNI HISOBLASH' : 'ОНЛАЙН-КАЛЬКУЛЯТОР'}
              </div>

              <div>
                <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                  {lang === 'uz' ? 'Tizim' : 'Система'}
                </label>
                <select
                  value={calcSystemId}
                  onChange={(e) => setCalcSystemId(e.target.value)}
                  className="w-full h-10 px-3 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[2px] text-[14px]"
                >
                  {initialCatalogSystems.map((sys) => (
                    <option key={sys.id} value={sys.id}>
                      {sys.title[lang]} ({sys.lightTransmission})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                    {lang === 'uz' ? 'Kenglik (sm)' : 'Ширина (см)'}
                  </label>
                  <input
                    type="number"
                    min={20}
                    max={500}
                    value={calcWidthCm}
                    onChange={(e) => setCalcWidthCm(e.target.value)}
                    className="w-full h-10 px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[2px] font-mono-tabular text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                    {lang === 'uz' ? 'Balandlik (sm)' : 'Высота (см)'}
                  </label>
                  <input
                    type="number"
                    min={20}
                    max={500}
                    value={calcHeightCm}
                    onChange={(e) => setCalcHeightCm(e.target.value)}
                    className="w-full h-10 px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[2px] font-mono-tabular text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                    {lang === 'uz' ? 'Soni' : 'Шт.'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={calcQty}
                    onChange={(e) => setCalcQty(e.target.value)}
                    className="w-full h-10 px-2.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[2px] font-mono-tabular text-[14px]"
                  />
                </div>
              </div>

              <div className="p-3 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] flex items-center justify-between">
                <span className="font-mono-tabular text-[12px] text-[var(--text-secondary)]">
                  {totalAreaSqm} m²
                </span>
                <span className="font-mono-tabular text-[18px] font-semibold text-[var(--accent-brand)]">
                  {estimatedTotalUzs > 0
                    ? `${lang === 'uz' ? '' : 'от '}${formatUzs(estimatedTotalUzs)}${lang === 'uz' ? ' dan' : ''}`
                    : selectedCalcSys?.priceLabel?.[lang] || '—'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!selectedCalcSys) return;
                  setProductInterest(selectedCalcSys.id);
                  const estText =
                    estimatedTotalUzs > 0 ? ` (~${formatUzs(estimatedTotalUzs)})` : '';
                  setClientNote(
                    lang === 'uz'
                      ? `Mini App hisob: ${selectedCalcSys.title.uz}, ${parsedW}×${parsedH} sm, ${parsedQty} dona${estText}`
                      : `Расчёт в Mini App: ${selectedCalcSys.title.ru}, ${parsedW}×${parsedH} см, ${parsedQty} шт.${estText}`
                  );
                  setTab('book');
                }}
                className="btn-tactile w-full h-11 bg-[var(--accent-brand)] text-[#FFFFFF] text-[13px] font-semibold rounded-[2px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>{lang === 'uz' ? 'Hisob bilan yozilish' : 'Перенести в запись'}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Sticky Bottom 3-Tab Mini App Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-[#0B0E14] text-[#FFFFFF] border-t border-[#232D3D]">
        <div className="max-w-[540px] mx-auto grid grid-cols-3 h-16">
          <button
            type="button"
            onClick={() => setTab('book')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer border-t-2 ${
              tab === 'book'
                ? 'border-[#2CE3F6] text-[#2CE3F6]'
                : 'border-transparent text-[#94A3B8]'
            }`}
          >
            <CalendarCheck className="w-4 h-4" strokeWidth={1.5} />
            <span>{lang === 'uz' ? 'Yozilish' : 'Запись'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('bookings');
              if (initData) fetchMyProfile(initData);
            }}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer border-t-2 ${
              tab === 'bookings'
                ? 'border-[#2CE3F6] text-[#2CE3F6]'
                : 'border-transparent text-[#94A3B8]'
            }`}
          >
            <ClipboardList className="w-4 h-4" strokeWidth={1.5} />
            <span>{lang === 'uz' ? 'Arizalar' : 'Мои заявки'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('calc')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer border-t-2 ${
              tab === 'calc'
                ? 'border-[#2CE3F6] text-[#2CE3F6]'
                : 'border-transparent text-[#94A3B8]'
            }`}
          >
            <Calculator className="w-4 h-4" strokeWidth={1.5} />
            <span>{lang === 'uz' ? 'Kalkulyator' : 'Калькулятор'}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
