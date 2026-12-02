'use client';

import {
  ArrowRight,
  Bot,
  CalendarCheck,
  Check,
  Clock,
  Info,
  MapPin,
  Moon,
  Phone,
  Send,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ClientLanguage, ProductInterest } from '@/db/schema';
import {
  CATALOG_SYSTEMS,
  DISTRICT_LABELS,
  formatDateDots,
  formatDateShort,
  formatUzs,
  PRODUCT_LABELS,
  TASHKENT_DISTRICTS,
} from '@/lib/constants';
import { LANDING_COPY } from '@/lib/landing-i18n';
import type { DaySlotsResult } from '@/lib/slots';
import { BookingAssistant } from './BookingAssistant';
import { MountSchematicSvg } from './MountSchematics';
import { PriceListPanel } from './PriceListPanel';

export interface PublicSpecialistItem {
  id: number;
  fullName: string;
  roleTitleRu: string;
  roleTitleUz: string;
  experienceYears: number;
}

export interface StoreInfo {
  phone: string;
  phone2?: string;
  addressRu: string;
  addressUz: string;
  hoursRu: string;
  hoursUz: string;
  mapUrl: string;
}

interface LandingClientProps {
  initialDays: DaySlotsResult[];
  initialNearest: { date: string; timeSlot: string } | null;
  initialSpecialists: PublicSpecialistItem[];
  botUsername: string;
  storeInfo: StoreInfo;
}

export function LandingClient({
  initialDays,
  initialNearest,
  initialSpecialists,
  botUsername,
  storeInfo,
}: LandingClientProps) {
  const [lang, setLang] = useState<ClientLanguage>('ru');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [days, setDays] = useState<DaySlotsResult[]>(initialDays);
  const [nearest, setNearest] = useState(initialNearest);
  const [selectedSpecialistId, setSelectedSpecialistId] = useState<number | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const firstAvailableDay =
    initialDays.find((d) => !d.isDayClosed && d.slots.some((s) => s.isAvailable))?.date ||
    initialDays[0]?.date ||
    '';
  const [selectedDate, setSelectedDate] = useState<string>(firstAvailableDay);
  const [selectedSlot, setSelectedSlot] = useState<string>(() => {
    const dayObj = initialDays.find((d) => d.date === firstAvailableDay);
    return dayObj?.slots.find((s) => s.isAvailable)?.timeSlot || '';
  });

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [district, setDistrict] = useState<(typeof TASHKENT_DISTRICTS)[number]>('Mirzo Ulugbek');
  const [address, setAddress] = useState('');
  const [productInterest, setProductInterest] = useState<ProductInterest>('combo');
  const [clientNote, setClientNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = useState<{
    bookingId: number;
    visitDate: string;
    timeSlot: string;
    specialistName: string | null;
    telegramDeeplink: string;
  } | null>(null);

  useEffect(() => {
    const savedLang = window.localStorage.getItem('combo_uz_lang');
    if (savedLang === 'ru' || savedLang === 'uz') {
      setLang(savedLang);
      document.documentElement.lang = savedLang;
    }

    const currentTheme = document.documentElement.dataset.theme;
    if (currentTheme === 'dark' || currentTheme === 'light') {
      setTheme(currentTheme);
    } else {
      const savedTheme = window.localStorage.getItem('combo_uz_theme');
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setTheme(savedTheme);
        document.documentElement.dataset.theme = savedTheme;
      }
    }
  }, []);

  function switchLanguage(next: ClientLanguage) {
    setLang(next);
    window.localStorage.setItem('combo_uz_lang', next);
    document.documentElement.lang = next;
  }

  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    window.localStorage.setItem('combo_uz_theme', next);
    document.documentElement.dataset.theme = next;
  }

  const t = LANDING_COPY[lang];
  const currentDayData = days.find((d) => d.date === selectedDate);

  async function refreshSlots(focusDate?: string, specId: number | null = selectedSpecialistId) {
    try {
      const qs = specId ? `days=14&specialistId=${specId}` : 'days=14';
      const res = await fetch(`/api/public/slots?${qs}`);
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
      // Keep existing state on transient error
    }
  }

  async function handleSelectSpecialist(specId: number | null) {
    setSelectedSpecialistId(specId);
    setCreatedBooking(null);
    setSubmitError(null);
    await refreshSlots(selectedDate, specId);
  }

  function handleSelectDate(dateStr: string) {
    setSelectedDate(dateStr);
    const dayObj = days.find((d) => d.date === dateStr);
    const firstOpen = dayObj?.slots.find((s) => s.isAvailable)?.timeSlot || '';
    setSelectedSlot(firstOpen);
    setCreatedBooking(null);
    setSubmitError(null);
  }

  function handleChooseSystem(systemId: ProductInterest) {
    setProductInterest(systemId);
    const el = document.getElementById('booking');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  async function handleSubmitBooking(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!selectedDate || !selectedSlot) {
      setSubmitError(
        lang === 'uz'
          ? "Iltimos, bo'sh sana va vaqtni tanlang."
          : 'Пожалуйста, выберите свободную дату и временной слот.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/public/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          phone,
          language: lang,
          district,
          address,
          visitDate: selectedDate,
          timeSlot: selectedSlot,
          productInterest,
          specialistId: selectedSpecialistId,
          clientNote: clientNote || null,
        }),
      });
      const data = (await res.json()) as {
        bookingId?: number;
        visitDate?: string;
        timeSlot?: string;
        specialistName?: string | null;
        telegramDeeplink?: string;
        error?: string;
      };

      if (!res.ok || !data.bookingId) {
        setSubmitError(
          data.error ||
            (lang === 'uz' ? 'Yozilishda xatolik yuz berdi' : 'Не удалось оформить заявку')
        );
        await refreshSlots(selectedDate);
        return;
      }

      setCreatedBooking({
        bookingId: data.bookingId,
        visitDate: data.visitDate || selectedDate,
        timeSlot: data.timeSlot || selectedSlot,
        specialistName: data.specialistName ?? null,
        telegramDeeplink:
          data.telegramDeeplink || `https://t.me/${botUsername}?start=booking_${data.bookingId}`,
      });
      setFullName('');
      setAddress('');
      setClientNote('');
      await refreshSlots(selectedDate);
    } catch {
      setSubmitError(
        lang === 'uz' ? 'Server bilan aloqa uzildi' : 'Ошибка соединения с сервером'
      );
    } finally {
      setSubmitting(false);
    }
  }

  const botUrl = `https://t.me/${botUsername}`;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Header (64px, 1px bottom border) */}
      <header className="sticky top-0 z-40 h-16 bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)]">
        <div className="max-w-[1320px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <a href="#" className="inline-flex items-center shrink-0">
            <img
              src={theme === 'dark' ? '/images/logo-dark.png' : '/images/logo-light.png'}
              alt="COMBO.UZ — интернет магазин жалюзи"
              className="h-9 sm:h-10 w-auto object-contain"
            />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-[14px] font-medium text-[var(--text-secondary)]">
            <a href="#systems" className="hover:text-[var(--text-primary)] transition-colors">
              {t.nav.systems}
            </a>
            <a href="#mounting" className="hover:text-[var(--text-primary)] transition-colors">
              {t.nav.mounting}
            </a>
            <a href="#booking" className="hover:text-[var(--text-primary)] transition-colors">
              {t.nav.booking}
            </a>
            <a href="#contacts" className="hover:text-[var(--text-primary)] transition-colors">
              {t.nav.contacts}
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {/* Light / Dark Theme Switcher */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={
                lang === 'uz'
                  ? theme === 'dark'
                    ? 'Yorug‘ mavzu'
                    : 'Tungi mavzu'
                  : theme === 'dark'
                    ? 'Светлая тема'
                    : 'Тёмная тема'
              }
              className="w-9 h-8 flex items-center justify-center border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] rounded-[2px] cursor-pointer transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>

            {/* Language Switcher RU / UZ */}
            <div className="relative flex items-center border border-[var(--border-hairline)] bg-[var(--bg-surface)] rounded-[2px]">
              <button
                type="button"
                onClick={() => switchLanguage('ru')}
                className={`px-2.5 h-8 font-mono-tabular text-[12px] font-medium cursor-pointer border-b-2 tab-underline-transition ${
                  lang === 'ru'
                    ? 'border-[var(--accent-logo)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                RU
              </button>
              <div className="w-[1px] h-4 bg-[var(--border-hairline)]" />
              <button
                type="button"
                onClick={() => switchLanguage('uz')}
                className={`px-2.5 h-8 font-mono-tabular text-[12px] font-medium cursor-pointer border-b-2 tab-underline-transition ${
                  lang === 'uz'
                    ? 'border-[var(--accent-logo)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                UZ
              </button>
            </div>

            <a
              href="#booking"
              className="hidden sm:inline-flex items-center h-9 px-4 bg-[var(--bg-invert)] text-[var(--text-invert)] text-[13px] font-medium rounded-[2px] hover:bg-[var(--accent-brand)] hover:text-[#FFFFFF] transition-colors"
            >
              {t.nav.cta}
            </a>
          </div>
        </div>
      </header>

      {/* Hero (Asymmetric split 7 / 5) */}
      <section className="border-b border-[var(--border-hairline)]">
        <div className="max-w-[1320px] mx-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Left 7 cols */}
          <div className="lg:col-span-7 px-4 sm:px-6 py-12 lg:py-16 lg:border-r border-[var(--border-hairline)] flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <div className="font-mono-tabular text-[12px] tracking-[0.06em] uppercase text-[var(--text-secondary)]">
                {t.hero.eyebrow}
              </div>

              <h1
                className="font-semibold text-[var(--text-primary)] tracking-[-0.03em]"
                style={{ fontSize: 'clamp(2.35rem, 4.6vw, 4.1rem)', lineHeight: 1.04 }}
              >
                {t.hero.title}
              </h1>

              <p className="text-[16px] text-[var(--text-secondary)] max-w-[580px] leading-[1.6]">
                {t.hero.subtitle}
              </p>

              {/* Live DB nearest slot indicator */}
              <div className="inline-flex items-center gap-2.5 px-3.5 py-2 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px]">
                <span className="w-2 h-2 bg-[var(--accent-logo)] inline-block" />
                <span className="text-[13px] text-[var(--text-secondary)]">
                  {t.hero.nearestPrefix}
                </span>
                <span className="font-mono-tabular text-[13px] font-semibold text-[var(--text-primary)]">
                  {nearest
                    ? `${formatDateShort(nearest.date, lang)} · ${nearest.timeSlot.replace('-', '–')}`
                    : t.hero.nearestFallback}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setAssistantOpen(true)}
                className="h-11 px-6 bg-[var(--accent-brand)] text-[#FFFFFF] text-[14px] font-medium rounded-[2px] hover:bg-[var(--bg-invert)] hover:text-[var(--text-invert)] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Bot className="w-4 h-4" strokeWidth={1.5} />
                {lang === 'uz' ? 'Assistent orqali yozilish' : 'Записаться через ассистента'}
              </button>
              <a
                href="#booking"
                className="h-11 px-5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] text-[14px] font-medium rounded-[2px] hover:bg-[var(--bg-invert)] hover:text-[var(--text-invert)] transition-colors inline-flex items-center gap-2"
              >
                <CalendarCheck className="w-4 h-4" strokeWidth={1.5} />
                {t.hero.ctaPrimary}
              </a>
              <a
                href={botUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 px-4 bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)] text-[14px] font-medium rounded-[2px] hover:border-[var(--border-strong)] transition-colors inline-flex items-center gap-2"
              >
                <Send className="w-4 h-4" strokeWidth={1.5} />
                {t.hero.ctaSecondary}
              </a>
            </div>
          </div>

          {/* Right 5 cols: Architectural product photo + specs bar */}
          <div className="lg:col-span-5 bg-[var(--bg-surface)] flex flex-col">
            <div className="relative flex-1 min-h-[300px] lg:min-h-[420px] overflow-hidden border-t lg:border-t-0 border-[var(--border-hairline)]">
              <img
                src="/images/hero-combo.jpg"
                alt="COMBO.UZ Day-Night architectural blinds"
                className="w-full h-full object-cover animate-blind-reveal"
              />
            </div>
            <div className="grid grid-cols-3 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
              <div className="p-3.5 border-r border-[var(--border-hairline)]">
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {t.hero.specWidthLabel}
                </div>
                <div className="font-mono-tabular text-[12px] font-semibold mt-0.5">
                  {t.hero.specWidthVal}
                </div>
              </div>
              <div className="p-3.5 border-r border-[var(--border-hairline)]">
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {t.hero.specFabricLabel}
                </div>
                <div className="font-mono-tabular text-[12px] font-semibold mt-0.5">
                  {t.hero.specFabricVal}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {t.hero.specWarrantyLabel}
                </div>
                <div className="font-mono-tabular text-[12px] font-semibold mt-0.5">
                  {t.hero.specWarrantyVal}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 01 / 04: Catalog of Systems */}
      <section id="systems" className="border-b border-[var(--border-hairline)]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-[var(--border-hairline)]">
            <div>
              <div className="font-mono-tabular text-[12px] text-[var(--accent-brand)] tracking-[0.06em]">
                {t.catalog.sectionIndex}
              </div>
              <h2 className="text-[32px] font-semibold tracking-[-0.025em] mt-1">
                {t.catalog.title}
              </h2>
            </div>
            <p className="text-[15px] text-[var(--text-secondary)] max-w-[460px]">
              {t.catalog.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-l border-r border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {CATALOG_SYSTEMS.map((sys) => {
              const isSelected = productInterest === sys.id;
              return (
                <article
                  key={sys.id}
                  className="border-b border-r border-[var(--border-hairline)] flex flex-col justify-between"
                >
                  <div>
                    <div className="px-5 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between bg-[var(--bg-canvas)]">
                      <span className="font-mono-tabular text-[12px] font-semibold text-[var(--text-secondary)]">
                        SYS // {sys.index}
                      </span>
                      <span className="font-mono-tabular text-[12px] font-semibold text-[var(--text-primary)]">
                        {sys.priceLabel
                          ? sys.priceLabel[lang]
                          : `${t.catalog.fromPrefix}${formatUzs(sys.pricePerSqmUzs).replace(' UZS', '')} ${t.catalog.priceSuffix}`}
                      </span>
                    </div>

                    <div className="h-52 overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
                      <img
                        src={sys.image}
                        alt={sys.title[lang]}
                        className="w-full h-full object-cover animate-blind-reveal"
                      />
                    </div>

                    <div className="p-5 space-y-3">
                      <h3 className="text-[18px] font-semibold tracking-[-0.015em]">
                        {sys.title[lang]}
                      </h3>
                      <p className="text-[14px] text-[var(--text-secondary)] leading-[1.5]">
                        {sys.subtitle[lang]}
                      </p>

                      <div className="grid grid-cols-2 border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                        <div className="p-2.5 border-r border-[var(--border-hairline)]">
                          <div className="text-[11px] text-[var(--text-secondary)]">
                            {t.catalog.lightLabel}
                          </div>
                          <div className="font-mono-tabular text-[13px] font-semibold mt-0.5">
                            {sys.lightTransmission}
                          </div>
                        </div>
                        <div className="p-2.5">
                          <div className="text-[11px] text-[var(--text-secondary)]">
                            {t.catalog.widthLabel}
                          </div>
                          <div className="font-mono-tabular text-[13px] font-semibold mt-0.5">
                            {sys.widthRange}
                          </div>
                        </div>
                      </div>

                      <ul className="space-y-1 pt-1">
                        {sys.specs[lang].map((sp) => (
                          <li
                            key={sp}
                            className="text-[13px] text-[var(--text-secondary)] flex items-start gap-2"
                          >
                            <span className="font-mono-tabular text-[var(--accent-brand)]">—</span>
                            <span>{sp}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="p-5 pt-0">
                    <button
                      type="button"
                      onClick={() => handleChooseSystem(sys.id)}
                      className={`w-full h-10 text-[13px] font-medium rounded-[2px] border transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--bg-invert)] text-[var(--text-invert)] border-[var(--border-strong)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)] hover:bg-[var(--accent-brand)] hover:text-[#FFFFFF] hover:border-[var(--accent-brand)]'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-4 h-4" strokeWidth={1.5} />
                          {t.catalog.selectedBtn}
                        </>
                      ) : (
                        <>
                          {t.catalog.selectBtn}
                          <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}

            {/* Engineering Consultation 11th grid cell */}
            <div className="border-b border-r border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-6 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="font-mono-tabular text-[12px] text-[var(--text-secondary)]">
                  SYS // 11
                </div>
                <SlidersHorizontal
                  className="w-6 h-6 text-[var(--text-primary)]"
                  strokeWidth={1.5}
                />
                <h3 className="text-[18px] font-semibold">{t.booking.consultationOption}</h3>
                <p className="text-[14px] text-[var(--text-secondary)]">
                  {lang === 'uz'
                    ? "Qaysi tizim derazangizga mos kelishini bilmasangiz, muhandis barcha turlardagi namunalarni olib keladi."
                    : 'Не уверены, какая система подойдет под ваши створки и откосы? Мастер привезет образцы всех систем на месте.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleChooseSystem('consultation')}
                className="mt-6 w-full h-10 bg-[var(--bg-invert)] text-[var(--text-invert)] text-[13px] font-medium rounded-[2px] hover:bg-[var(--accent-brand)] hover:text-[#FFFFFF] transition-colors cursor-pointer"
              >
                {t.catalog.selectBtn}
              </button>
            </div>

            {/* Designer & Assistant 12th grid cell */}
            <div className="border-b border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="font-mono-tabular text-[12px] text-[var(--accent-brand)]">
                  SYS // 12
                </div>
                <Bot className="w-6 h-6 text-[var(--accent-brand)]" strokeWidth={1.5} />
                <h3 className="text-[18px] font-semibold">
                  {lang === 'uz' ? 'Assistent bilan tanlash' : 'Подбор через ассистента'}
                </h3>
                <p className="text-[14px] text-[var(--text-secondary)]">
                  {lang === 'uz'
                    ? 'Tuman, tizim va mutaxassisni yozishma orqali tanlang — bir daqiqada bo‘sh vaqtni band qilamiz.'
                    : 'Напишите нужную систему и район — ассистент подскажет ориентир цены по прайсу и подберет специалиста.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssistantOpen(true)}
                className="mt-6 w-full h-10 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] text-[13px] font-medium rounded-[2px] hover:bg-[var(--accent-brand)] hover:text-[#FFFFFF] hover:border-[var(--accent-brand)] transition-colors cursor-pointer"
              >
                {lang === 'uz' ? 'Assistentni ochish' : 'Открыть ассистента'}
              </button>
            </div>
          </div>

          <PriceListPanel lang={lang} />
        </div>
      </section>

      {/* Section 02 / 04: 4 Engineering Ways of Measuring & Mounting */}
      <section
        id="mounting"
        className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]"
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-[var(--border-hairline)]">
            <div>
              <div className="font-mono-tabular text-[12px] text-[var(--accent-brand)] tracking-[0.06em]">
                {t.mounting.sectionIndex}
              </div>
              <h2 className="text-[32px] font-semibold tracking-[-0.025em] mt-1">
                {t.mounting.title}
              </h2>
            </div>
            <p className="text-[15px] text-[var(--text-secondary)] max-w-[460px]">
              {t.mounting.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-l border-[var(--border-hairline)]">
            {t.mounting.items.map((item) => (
              <div
                key={item.id}
                className="border-r border-b border-[var(--border-hairline)] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-[12px] font-semibold text-[var(--accent-brand)]">
                      {item.index}
                    </span>
                    <span className="font-mono-tabular text-[11px] px-2 py-0.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[2px]">
                      {item.tolerance}
                    </span>
                  </div>
                  <MountSchematicSvg type={item.id} />
                  <h3 className="text-[16px] font-semibold leading-snug">{item.title}</h3>
                </div>
                <p className="text-[13px] text-[var(--text-secondary)] leading-[1.55]">
                  {item.pros}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 03 / 04: Live Online Booking Module */}
      <section
        id="booking"
        className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-[var(--border-hairline)]">
            <div>
              <div className="font-mono-tabular text-[12px] text-[var(--accent-brand)] tracking-[0.06em]">
                {t.booking.sectionIndex}
              </div>
              <h2 className="text-[32px] font-semibold tracking-[-0.025em] mt-1">
                {t.booking.title}
              </h2>
            </div>
            <p className="text-[15px] text-[var(--text-secondary)] max-w-[460px]">
              {t.booking.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 border border-t-0 border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {/* Left column: Optional specialist + Date picker + Live Slots */}
            <div className="lg:col-span-6 p-6 lg:border-r border-b lg:border-b-0 border-[var(--border-hairline)] space-y-6">
              {initialSpecialists.length > 0 && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="text-[13px] font-semibold uppercase tracking-[0.04em] text-[var(--text-primary)]">
                      {lang === 'uz'
                        ? '0. Mutaxassisni tanlash (ixtiyoriy)'
                        : '0. Специалист (по желанию)'}
                    </div>
                    <button
                      type="button"
                      onClick={() => setAssistantOpen(true)}
                      className="text-[12px] font-medium text-[var(--accent-brand)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Bot className="w-3.5 h-3.5" strokeWidth={1.5} />
                      {lang === 'uz' ? 'Yordamchi orqali tanlash' : 'Подобрать через ассистента'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectSpecialist(null)}
                      className={`p-2.5 text-left border rounded-[2px] transition-colors cursor-pointer ${
                        selectedSpecialistId === null
                          ? 'bg-[var(--bg-invert)] text-[var(--text-invert)] border-[var(--border-strong)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="text-[12px] font-semibold">
                        {lang === 'uz'
                          ? 'Istalgan bo‘sh mutaxassis'
                          : 'Любой свободный специалист'}
                      </div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          selectedSpecialistId === null
                            ? 'text-[var(--text-invert)]/75'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {lang === 'uz' ? 'Tezkor tayinlash' : 'Ближайший свободный мастер'}
                      </div>
                    </button>
                    {initialSpecialists.map((spec) => {
                      const active = selectedSpecialistId === spec.id;
                      return (
                        <button
                          key={spec.id}
                          type="button"
                          onClick={() => handleSelectSpecialist(spec.id)}
                          className={`p-2.5 text-left border rounded-[2px] transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--bg-invert)] text-[var(--text-invert)] border-[var(--border-strong)]'
                              : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div className="text-[12px] font-semibold">{spec.fullName}</div>
                          <div
                            className={`text-[11px] mt-0.5 truncate ${
                              active
                                ? 'text-[var(--text-invert)]/75'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            {lang === 'uz' ? spec.roleTitleUz : spec.roleTitleRu} ·{' '}
                            {spec.experienceYears} {lang === 'uz' ? 'yil' : 'л.'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <div className="text-[13px] font-semibold uppercase tracking-[0.04em] text-[var(--text-primary)] mb-3">
                  {t.booking.stepDateLabel}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {days.slice(0, 12).map((d) => {
                    const openCount = d.slots.filter((s) => s.isAvailable).length;
                    const disabled = d.isDayClosed || openCount === 0;
                    const isSelected = selectedDate === d.date;
                    return (
                      <button
                        key={d.date}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleSelectDate(d.date)}
                        className={`p-2.5 text-left border rounded-[2px] transition-colors ${
                          isSelected
                            ? 'bg-[var(--bg-invert)] text-[var(--text-invert)] border-[var(--border-strong)]'
                            : disabled
                              ? 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]/60 border-[var(--border-hairline)] cursor-not-allowed line-through'
                              : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] cursor-pointer'
                        }`}
                      >
                        <div className="font-mono-tabular text-[12px] font-semibold">
                          {formatDateShort(d.date, lang)}
                        </div>
                        <div
                          className={`font-mono-tabular text-[11px] mt-0.5 ${
                            isSelected
                              ? 'text-[var(--text-invert)]/75'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {disabled
                            ? t.booking.slotBusy
                            : `${openCount} ${lang === 'uz' ? "bo'sh" : 'своб.'}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[13px] font-semibold uppercase tracking-[0.04em] text-[var(--text-primary)] mb-3">
                  {t.booking.stepSlotLabel}
                </div>
                {currentDayData?.isDayClosed ? (
                  <div className="p-4 border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[13px] text-[var(--text-secondary)]">
                    {t.booking.dayClosedNote}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(currentDayData?.slots || []).map((slot) => {
                      const isChosen = selectedSlot === slot.timeSlot && slot.isAvailable;
                      return (
                        <button
                          key={slot.timeSlot}
                          type="button"
                          disabled={!slot.isAvailable}
                          onClick={() => setSelectedSlot(slot.timeSlot)}
                          className={`h-11 px-3.5 border rounded-[2px] flex items-center justify-between font-mono-tabular text-[13px] transition-colors ${
                            isChosen
                              ? 'bg-[var(--bg-invert)] text-[var(--text-invert)] border-[var(--border-strong)]'
                              : !slot.isAvailable
                                ? 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]/60 border-[var(--border-hairline)] line-through cursor-not-allowed'
                                : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] cursor-pointer'
                          }`}
                        >
                          <span>{slot.timeSlot.replace('-', '–')}</span>
                          <span className="text-[11px]">
                            {slot.isAvailable ? t.booking.slotFree : t.booking.slotBusy}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                    {t.booking.botFastTrackTitle}
                  </div>
                  <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                    {t.booking.botFastTrackDesc}
                  </p>
                </div>
                <a
                  href={botUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 h-9 px-3.5 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] text-[12px] font-medium rounded-[2px] hover:bg-[var(--bg-invert)] hover:text-[var(--text-invert)] transition-colors inline-flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                  {t.booking.botFastTrackBtn}
                </a>
              </div>
            </div>

            {/* Right column: Booking form OR Confirmation */}
            <div className="lg:col-span-6 p-6">
              {createdBooking ? (
                <div className="h-full flex flex-col justify-between space-y-6">
                  <div className="p-5 border border-[var(--status-success)] bg-[var(--bg-canvas)] space-y-3">
                    <div className="inline-flex items-center gap-2 text-[var(--status-success)] text-[13px] font-semibold">
                      <Check className="w-4 h-4" strokeWidth={1.5} />
                      <span>
                        {t.booking.successTitlePrefix}{' '}
                        <span className="font-mono-tabular">#{createdBooking.bookingId}</span>
                      </span>
                    </div>
                    <div className="font-mono-tabular text-[15px] font-semibold text-[var(--text-primary)]">
                      {formatDateDots(createdBooking.visitDate)} ·{' '}
                      {createdBooking.timeSlot.replace('-', '–')}
                    </div>
                    {createdBooking.specialistName && (
                      <div className="text-[13px] font-medium text-[var(--text-primary)]">
                        {lang === 'uz' ? 'Mutaxassis:' : 'Специалист:'}{' '}
                        {createdBooking.specialistName}
                      </div>
                    )}
                    <p className="text-[14px] text-[var(--text-secondary)]">
                      {t.booking.successBody}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <a
                      href={createdBooking.telegramDeeplink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-11 px-5 bg-[var(--accent-brand)] text-[#FFFFFF] text-[14px] font-medium rounded-[2px] hover:bg-[var(--bg-invert)] hover:text-[var(--text-invert)] transition-colors flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" strokeWidth={1.5} />
                      {t.booking.successTgBtn}
                    </a>
                    <button
                      type="button"
                      onClick={() => setCreatedBooking(null)}
                      className="w-full h-10 border border-[var(--border-hairline)] text-[13px] font-medium rounded-[2px] hover:border-[var(--border-strong)] cursor-pointer"
                    >
                      {t.booking.successNewBtn}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitBooking} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="text-[13px] font-semibold uppercase tracking-[0.04em] text-[var(--text-primary)]">
                      {t.booking.formTitle}
                    </div>
                    {selectedDate && selectedSlot && (
                      <div className="font-mono-tabular text-[12px] text-[var(--accent-brand)] font-semibold">
                        {formatDateDots(selectedDate)} · {selectedSlot.replace('-', '–')}
                      </div>
                    )}
                  </div>

                  {submitError && (
                    <div className="p-3 border border-[var(--status-danger)] text-[var(--status-danger)] text-[13px] rounded-[2px]">
                      {submitError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[12px] text-[var(--text-secondary)] mb-1">
                        {t.booking.nameLabel}
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={t.booking.namePlaceholder}
                        className="w-full h-10 px-3 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] text-[14px] focus:outline-none focus:border-[var(--border-strong)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] text-[var(--text-secondary)] mb-1">
                        {t.booking.phoneLabel}
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={t.booking.phonePlaceholder}
                        className="w-full h-10 px-3 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] font-mono-tabular text-[14px] focus:outline-none focus:border-[var(--border-strong)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[12px] text-[var(--text-secondary)] mb-1">
                        {t.booking.districtLabel}
                      </label>
                      <select
                        value={district}
                        onChange={(e) =>
                          setDistrict(e.target.value as (typeof TASHKENT_DISTRICTS)[number])
                        }
                        className="w-full h-10 px-2.5 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] text-[14px] focus:outline-none focus:border-[var(--border-strong)]"
                      >
                        {TASHKENT_DISTRICTS.map((d) => (
                          <option key={d} value={d}>
                            {DISTRICT_LABELS[d][lang]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[12px] text-[var(--text-secondary)] mb-1">
                        {t.booking.systemLabel}
                      </label>
                      <select
                        value={productInterest}
                        onChange={(e) => setProductInterest(e.target.value as ProductInterest)}
                        className="w-full h-10 px-2.5 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] text-[14px] focus:outline-none focus:border-[var(--border-strong)]"
                      >
                        {(Object.keys(PRODUCT_LABELS) as ProductInterest[]).map((key) => (
                          <option key={key} value={key}>
                            {PRODUCT_LABELS[key][lang]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] text-[var(--text-secondary)] mb-1">
                      {t.booking.addressLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder={t.booking.addressPlaceholder}
                      className="w-full h-10 px-3 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] text-[14px] focus:outline-none focus:border-[var(--border-strong)]"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] text-[var(--text-secondary)] mb-1">
                      {t.booking.noteLabel}
                    </label>
                    <input
                      type="text"
                      value={clientNote}
                      onChange={(e) => setClientNote(e.target.value)}
                      placeholder={t.booking.notePlaceholder}
                      className="w-full h-10 px-3 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] text-[14px] focus:outline-none focus:border-[var(--border-strong)]"
                    />
                  </div>

                  <div className="p-3.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[2px] flex items-start gap-2.5">
                    <Info
                      className="w-4 h-4 text-[var(--accent-brand)] shrink-0 mt-0.5"
                      strokeWidth={1.5}
                    />
                    <div className="text-[12px] leading-[1.5] space-y-0.5">
                      <div className="font-semibold text-[var(--text-primary)]">
                        {t.booking.visitFeeTitle}
                      </div>
                      <div className="text-[var(--status-success)] font-medium">
                        {t.booking.visitFeeFree}
                      </div>
                      <div className="text-[var(--text-secondary)]">
                        {t.booking.visitFeePaid}
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !selectedSlot}
                    className="w-full h-11 bg-[var(--accent-brand)] text-[#FFFFFF] text-[14px] font-medium rounded-[2px] hover:bg-[var(--bg-invert)] hover:text-[var(--text-invert)] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? t.booking.submittingBtn : t.booking.submitBtn}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 04 / 04: Store Address & Contacts */}
      <section
        id="contacts"
        className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]"
      >
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-[var(--border-hairline)]">
            <div>
              <div className="font-mono-tabular text-[12px] text-[var(--accent-brand)] tracking-[0.06em]">
                {t.footer.sectionIndex}
              </div>
              <h2 className="text-[32px] font-semibold tracking-[-0.025em] mt-1">
                {lang === 'uz' ? "Do'kon manzili va aloqa" : 'Контакты и адрес магазина'}
              </h2>
            </div>
            <p className="text-[15px] text-[var(--text-secondary)] max-w-[460px]">
              {lang === 'uz'
                ? 'Shourumda mato va mexanizm namunalarini ko‘rishingiz yoki o‘lchovchini uyga chaqirishingiz mumkin.'
                : 'Вы можете посмотреть образцы тканей в шоуруме магазина или вызвать замерщика с каталогами на дом.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 border-l border-[var(--border-hairline)]">
            <div className="border-r border-b border-[var(--border-hairline)] p-6 space-y-2.5">
              <div className="flex items-center gap-2 text-[12px] uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                <MapPin className="w-4 h-4 text-[var(--accent-brand)]" strokeWidth={1.5} />
                {t.footer.addressLabel}
              </div>
              <div className="text-[16px] font-semibold text-[var(--text-primary)] leading-snug">
                {lang === 'uz' ? storeInfo.addressUz : storeInfo.addressRu}
              </div>
              <a
                href={storeInfo.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--accent-brand)] hover:text-[var(--text-primary)] pt-1"
              >
                {lang === 'uz' ? 'Xaritada ochish' : 'Открыть на карте'}
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </a>
            </div>

            <div className="border-r border-b border-[var(--border-hairline)] p-6 space-y-2.5">
              <div className="flex items-center gap-2 text-[12px] uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                <Phone className="w-4 h-4 text-[var(--accent-brand)]" strokeWidth={1.5} />
                {t.footer.phoneLabel}
              </div>
              <a
                href={`tel:${storeInfo.phone.replace(/\s+/g, '')}`}
                className="block font-mono-tabular text-[18px] font-semibold text-[var(--text-primary)] hover:text-[var(--accent-brand)]"
              >
                {storeInfo.phone}
              </a>
              {storeInfo.phone2 && (
                <a
                  href={`tel:${storeInfo.phone2.replace(/\s+/g, '')}`}
                  className="block font-mono-tabular text-[16px] font-medium text-[var(--text-primary)] hover:text-[var(--accent-brand)]"
                >
                  {storeInfo.phone2}
                </a>
              )}
              <a
                href={botUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] pt-1"
              >
                <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                Telegram: @{botUsername}
              </a>
            </div>

            <div className="border-r border-b border-[var(--border-hairline)] p-6 space-y-2.5">
              <div className="flex items-center gap-2 text-[12px] uppercase tracking-[0.05em] text-[var(--text-secondary)]">
                <Clock className="w-4 h-4 text-[var(--accent-brand)]" strokeWidth={1.5} />
                {t.footer.hoursLabel}
              </div>
              <div className="font-mono-tabular text-[16px] font-semibold text-[var(--text-primary)]">
                {lang === 'uz' ? storeInfo.hoursUz : storeInfo.hoursRu}
              </div>
              <p className="text-[13px] text-[var(--text-secondary)]">
                {lang === 'uz'
                  ? "Har bir vaqt oralig'ida bir nechta mutaxassislarimiz ishlaydi."
                  : 'В каждом временном интервале работают несколько выездных специалистов.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[var(--bg-rail)] text-[#FFFFFF]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-[#2B2D33]">
            <div>
              <img
                src="/images/logo-dark.png"
                alt="COMBO.UZ — интернет магазин жалюзи"
                className="h-10 w-auto object-contain"
              />
              <p className="text-[13px] text-[#8E929B] mt-3">{t.footer.copyright}</p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[12px] text-[#8E929B]">
                <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />
                {t.footer.addressLabel}
              </div>
              <div className="text-[14px] text-[#FFFFFF]">
                {lang === 'uz' ? storeInfo.addressUz : storeInfo.addressRu}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[12px] text-[#8E929B]">
                <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                {t.footer.hoursLabel}
              </div>
              <div className="font-mono-tabular text-[14px] text-[#FFFFFF]">
                {lang === 'uz' ? storeInfo.hoursUz : storeInfo.hoursRu}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[12px] text-[#8E929B]">
                <Phone className="w-3.5 h-3.5" strokeWidth={1.5} />
                {t.footer.phoneLabel}
              </div>
              <a
                href={`tel:${storeInfo.phone.replace(/\s+/g, '')}`}
                className="block font-mono-tabular text-[15px] font-semibold text-[#FFFFFF] hover:text-[#2CE3F6]"
              >
                {storeInfo.phone}
              </a>
              {storeInfo.phone2 && (
                <a
                  href={`tel:${storeInfo.phone2.replace(/\s+/g, '')}`}
                  className="block font-mono-tabular text-[14px] text-[#D1DBE5] hover:text-[#2CE3F6]"
                >
                  {storeInfo.phone2}
                </a>
              )}
              <a
                href={botUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[13px] text-[#D1DBE5] hover:text-[#2CE3F6]"
              >
                <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                @{botUsername}
              </a>
            </div>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-between text-[12px] text-[#8E929B]">
            <span>© {new Date().getFullYear()} COMBO.UZ</span>
            <span className="font-mono-tabular">TASHKENT · UTC+5</span>
          </div>
        </div>
      </footer>

      <BookingAssistant
        lang={lang}
        open={assistantOpen}
        onOpenChange={setAssistantOpen}
        onBookingCreated={() => refreshSlots(selectedDate, selectedSpecialistId)}
      />
    </div>
  );
}
