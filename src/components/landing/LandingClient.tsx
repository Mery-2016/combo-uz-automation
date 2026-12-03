'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  Bot,
  Calculator,
  CalendarCheck,
  Check,
  Clock,
  Info,
  LayoutGrid,
  MapPin,
  Moon,
  MoveHorizontal,
  Phone,
  Send,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ClientLanguage, MountType } from '@/db/schema';
import type { CatalogSystemDTO } from '@/lib/catalog';
import {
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
import { HeroLightSimulator } from './HeroLightSimulator';
import { MountSchematicSvg } from './MountSchematics';
import { PriceListPanel } from './PriceListPanel';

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
  initialCatalogSystems: CatalogSystemDTO[];
  botUsername: string;
  storeInfo: StoreInfo;
}

export function LandingClient({
  initialDays,
  initialNearest,
  initialCatalogSystems,
  botUsername,
  storeInfo,
}: LandingClientProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const railSectionRef = useRef<HTMLElement>(null);
  const railTrackRef = useRef<HTMLDivElement>(null);
  const marqueeRef = useRef<HTMLDivElement>(null);
  const mountStageRef = useRef<HTMLDivElement>(null);

  const [lang, setLang] = useState<ClientLanguage>('ru');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [days, setDays] = useState<DaySlotsResult[]>(initialDays);
  const [nearest, setNearest] = useState(initialNearest);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const [catalogView, setCatalogView] = useState<'rail' | 'grid'>('rail');
  const [railProgress, setRailProgress] = useState(0);
  const [activeMount, setActiveMount] = useState<MountType>('wall');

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
  const [productInterest, setProductInterest] = useState<string>(
    initialCatalogSystems[0]?.id || 'combo'
  );
  const [clientNote, setClientNote] = useState('');
  const [calcSystemId, setCalcSystemId] = useState<string>(
    initialCatalogSystems[0]?.id || 'combo'
  );
  const [calcWidthCm, setCalcWidthCm] = useState<string>('160');
  const [calcHeightCm, setCalcHeightCm] = useState<string>('180');
  const [calcQty, setCalcQty] = useState<string>('1');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = useState<{
    bookingId: number;
    visitDate: string;
    timeSlot: string;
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

  // Multi-stage GSAP Timeline + ScrollTrigger Pinned Horizontal Showcase + ContainerAnimation
  useEffect(() => {
    if (!rootRef.current) return;
    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia();
    let marqueeTween: gsap.core.Tween | null = null;

    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // 1. Hairline header scroll progress indicator
        gsap.to('.scroll-progress-bar', {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: rootRef.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.2,
          },
        });

        // 2. Hero Master Timeline (6-slat shutter opening + staggered typography wave)
        const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        heroTl
          .addLabel('slats', 0)
          .fromTo(
            '.hero-shutter-slat',
            { scaleY: 1 },
            {
              scaleY: 0,
              duration: 0.56,
              stagger: 0.055,
              ease: 'power4.inOut',
            },
            'slats'
          )
          .from('.hero-coord-tag', { opacity: 0, x: -12, duration: 0.45 }, 'slats+=0.25')
          .from('.hero-sim-dock', { opacity: 0, y: 16, duration: 0.5 }, 'slats+=0.28')
          .addLabel('type', 0.05)
          .from('.hero-eyebrow', { opacity: 0, x: -14, duration: 0.45 }, 'type')
          .from('.hero-title', { opacity: 0, y: 26, duration: 0.65 }, 'type+=0.05')
          .from('.hero-subtitle', { opacity: 0, y: 18, duration: 0.55 }, 'type+=0.12')
          .from('.hero-nearest', { opacity: 0, y: 12, duration: 0.45 }, 'type+=0.18')
          .from('.hero-cta', { opacity: 0, y: 12, duration: 0.5 }, 'type+=0.22')
          .from(
            '.hero-ribbon-item',
            {
              opacity: 0,
              y: 18,
              duration: 0.52,
              stagger: { amount: 0.22, from: 'start' },
            },
            0.24
          );

        // 3. Hero photo scrubbed depth parallax
        gsap.fromTo(
          '.hero-photo-parallax',
          { scale: 1.08, yPercent: -3 },
          {
            scale: 1,
            yPercent: 5,
            ease: 'none',
            scrollTrigger: {
              trigger: '.hero-section',
              start: 'top top',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        );

        // 4. Infinite architectural ticker marquee
        if (marqueeRef.current) {
          marqueeTween = gsap.to(marqueeRef.current, {
            xPercent: -50,
            duration: 28,
            ease: 'none',
            repeat: -1,
          });
        }

        // 5. Desktop Pinned Horizontal Showcase (when catalogView === 'rail' & >= 1024px)
        mm.add('(min-width: 1024px)', () => {
          if (catalogView === 'rail' && railSectionRef.current && railTrackRef.current) {
            const track = railTrackRef.current;
            const wrapper = railSectionRef.current;

            const getScrollDist = () => Math.max(0, track.scrollWidth - wrapper.clientWidth + 48);

            const horizontalTween = gsap.to(track, {
              x: () => -getScrollDist(),
              ease: 'none', // Required for containerAnimation sync
              scrollTrigger: {
                trigger: wrapper,
                pin: true,
                scrub: 0.75,
                invalidateOnRefresh: true,
                start: 'top 64px',
                end: () => `+=${Math.max(400, getScrollDist())}`,
                onUpdate: (self) => {
                  setRailProgress(self.progress);
                },
              },
            });

            // Nested containerAnimation parallax on every horizontal card image
            gsap.utils.toArray<HTMLElement>('.rail-card-photo').forEach((img) => {
              gsap.fromTo(
                img,
                { xPercent: -5, scale: 1.08 },
                {
                  xPercent: 5,
                  scale: 1.02,
                  ease: 'none',
                  scrollTrigger: {
                    containerAnimation: horizontalTween,
                    trigger: img.closest('.rail-card') || img,
                    start: 'left right',
                    end: 'right left',
                    scrub: true,
                  },
                }
              );
            });
          } else {
            ScrollTrigger.batch('.catalog-card', {
              interval: 0.08,
              batchMax: 3,
              once: true,
              start: 'top 90%',
              onEnter: (batch) => {
                gsap.fromTo(
                  batch,
                  { opacity: 0, y: 24 },
                  { opacity: 1, y: 0, duration: 0.52, ease: 'power3.out', stagger: 0.07 }
                );
              },
            });
          }
        });

        // Mobile & Tablet Catalog batch reveal (no horizontal pin)
        mm.add('(max-width: 1023px)', () => {
          ScrollTrigger.batch('.catalog-card', {
            interval: 0.08,
            batchMax: 2,
            once: true,
            start: 'top 90%',
            onEnter: (batch) => {
              gsap.fromTo(
                batch,
                { opacity: 0, y: 22 },
                { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.07 }
              );
            },
          });
        });

        // 6. Scroll reveal blocks
        gsap.utils.toArray<HTMLElement>('.reveal-block').forEach((el) => {
          gsap.from(el, {
            opacity: 0,
            y: 24,
            duration: 0.6,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              once: true,
            },
          });
        });
      });
    }, rootRef);

    const handleMarqueeEnter = () => marqueeTween?.timeScale(0.3);
    const handleMarqueeLeave = () => marqueeTween?.timeScale(1);
    const marqueeNode = marqueeRef.current?.parentElement;
    marqueeNode?.addEventListener('mouseenter', handleMarqueeEnter);
    marqueeNode?.addEventListener('mouseleave', handleMarqueeLeave);

    return () => {
      marqueeNode?.removeEventListener('mouseenter', handleMarqueeEnter);
      marqueeNode?.removeEventListener('mouseleave', handleMarqueeLeave);
      ctx.revert();
      mm.revert();
    };
  }, [catalogView]);

  // Animate architectural blueprint SVG lines whenever activeMount changes
  useEffect(() => {
    if (!mountStageRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const lines = mountStageRef.current?.querySelectorAll<SVGGeometryElement>('.mount-draw-line');
      if (lines && lines.length > 0) {
        lines.forEach((el) => {
          try {
            const len = el.getTotalLength();
            gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
          } catch {
            // Skip elements without geometry length
          }
        });
        gsap.to(lines, {
          strokeDashoffset: 0,
          duration: 0.65,
          stagger: 0.04,
          ease: 'power2.out',
          clearProps: 'strokeDasharray,strokeDashoffset',
        });
      }
      gsap.from('.mount-draw-fill', {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 0.45,
        ease: 'power3.out',
      });
    }, mountStageRef);

    return () => ctx.revert();
  }, [activeMount]);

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
  const totalGalleryCards = initialCatalogSystems.length + 2;
  const activeRailNumber = Math.min(
    totalGalleryCards,
    Math.max(1, Math.round(railProgress * (totalGalleryCards - 1)) + 1)
  );
  const currentMountItem =
    t.mounting.items.find((m) => m.id === activeMount) || t.mounting.items[0];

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

  function handleApplyCalcToBooking() {
    if (!selectedCalcSys) return;
    setProductInterest(selectedCalcSys.id);
    const estText = estimatedTotalUzs > 0 ? ` (~${formatUzs(estimatedTotalUzs)})` : '';
    const noteText =
      lang === 'uz'
        ? `Onlayn hisob: ${selectedCalcSys.title.uz}, ${parsedW}×${parsedH} sm, ${parsedQty} dona${estText}`
        : `Расчёт: ${selectedCalcSys.title.ru}, ${parsedW}×${parsedH} см, ${parsedQty} шт.${estText}`;
    setClientNote(noteText);
    document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });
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
      // Keep existing state on transient error
    }
  }

  function handleSelectDate(dateStr: string) {
    setSelectedDate(dateStr);
    const dayObj = days.find((d) => d.date === dateStr);
    const firstOpen = dayObj?.slots.find((s) => s.isAvailable)?.timeSlot || '';
    setSelectedSlot(firstOpen);
    setCreatedBooking(null);
    setSubmitError(null);
  }

  function handleChooseSystem(systemId: string) {
    setProductInterest(systemId);
    document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });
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
          clientNote: clientNote || null,
        }),
      });
      const data = (await res.json()) as {
        bookingId?: number;
        visitDate?: string;
        timeSlot?: string;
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

  const marqueeItems =
    lang === 'uz'
      ? [
          'O‘Z ISHLAB CHIQARISHIMIZ',
          'TOSHKENT',
          '24 SOAT ICHIDA TASHRIF',
          '1–4 KUNDA TAYYORLASH',
          'KOMBO KUN-TUN',
          'ROLLO • TYUL • PLISSE',
          'MEXANIZMLARGA 24 OY KAFOLAT',
        ]
      : [
          'СОБСТВЕННОЕ ПРОИЗВОДСТВО',
          'ТАШКЕНТ',
          'ВЫЕЗД ЗА 24 ЧАСА',
          'ИЗГОТОВЛЕНИЕ 1–4 ДНЯ',
          'КОМБО ДЕНЬ-НОЧЬ',
          'РОЛЛО • ТЮЛЬ • ПЛИССЕ',
          'ГАРАНТИЯ 24 МЕСЯЦА',
        ];

  function renderSystemCard(sys: CatalogSystemDTO, variant: 'rail' | 'grid') {
    const isSelected = productInterest === sys.id;
    const isRail = variant === 'rail';
    return (
      <article
        key={sys.id}
        className={`${
          isRail
            ? 'rail-card shrink-0 w-[85vw] sm:w-[390px] lg:w-[410px] border-r border-[var(--border-hairline)]'
            : 'catalog-card border-b border-r border-[var(--border-hairline)]'
        } card-hover-lift flex flex-col justify-between bg-[var(--bg-surface)]`}
      >
        <div>
          <div className="px-5 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between bg-[var(--bg-canvas)]">
            <span className="font-mono-tabular text-[12px] font-semibold text-[var(--accent-brand)]">
              SYS // {sys.index}
            </span>
            <span className="font-mono-tabular text-[12px] font-semibold text-[var(--text-primary)]">
              {sys.priceLabel
                ? sys.priceLabel[lang]
                : `${t.catalog.fromPrefix}${formatUzs(sys.pricePerSqmUzs).replace(' UZS', '')} ${t.catalog.priceSuffix}`}
            </span>
          </div>

          <div className="h-48 sm:h-52 overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
            <img
              src={sys.image}
              alt={sys.title[lang]}
              className={`${isRail ? 'rail-card-photo' : 'card-photo-zoom'} w-full h-full object-cover`}
            />
          </div>

          <div className="p-5 space-y-3">
            <h3 className="text-[18px] font-semibold tracking-[-0.015em]">{sys.title[lang]}</h3>
            <p className="text-[14px] text-[var(--text-secondary)] leading-[1.5] line-clamp-2">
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
              {sys.specs[lang].slice(0, 3).map((sp) => (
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
            className={`btn-tactile w-full h-10 text-[13px] font-medium rounded-[2px] border flex items-center justify-center gap-2 cursor-pointer ${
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
  }

  return (
    <div ref={rootRef} className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Sticky Header + Scroll Progress Hairline */}
      <header className="sticky top-0 z-40 h-16 bg-[var(--bg-canvas)]/92 backdrop-blur-md border-b border-[var(--border-hairline)]">
        <div className="max-w-[1380px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <a href="#" className="inline-flex items-center shrink-0">
            <img
              src={theme === 'dark' ? '/images/logo-dark.png' : '/images/logo-light.png'}
              alt="COMBO.UZ — интернет магазин жалюзи"
              className="h-9 sm:h-10 w-auto object-contain"
            />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-[14px] font-medium text-[var(--text-secondary)]">
            <a href="#systems" className="nav-link-draw hover:text-[var(--text-primary)] transition-colors">
              {t.nav.systems}
            </a>
            <a href="#calculator" className="nav-link-draw hover:text-[var(--text-primary)] transition-colors">
              {lang === 'uz' ? 'Kalkulyator' : 'Калькулятор'}
            </a>
            <a href="#mounting" className="nav-link-draw hover:text-[var(--text-primary)] transition-colors">
              {t.nav.mounting}
            </a>
            <a href="#booking" className="nav-link-draw hover:text-[var(--text-primary)] transition-colors">
              {t.nav.booking}
            </a>
            <a href="#contacts" className="nav-link-draw hover:text-[var(--text-primary)] transition-colors">
              {t.nav.contacts}
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="btn-tactile w-9 h-8 flex items-center justify-center border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] rounded-[2px] cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>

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
              className="btn-tactile hidden sm:inline-flex items-center h-9 px-4 bg-[var(--bg-invert)] text-[var(--text-invert)] text-[13px] font-medium rounded-[2px] hover:bg-[var(--accent-brand)] hover:text-[#FFFFFF]"
            >
              {t.nav.cta}
            </a>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="scroll-progress-bar h-[2px] w-full bg-[var(--accent-logo)] origin-left scale-x-0"
        />
      </header>

      {/* Inverted Asymmetric Architectural Hero (Visual-Left 5 cols + Monumental-Type-Right 7 cols + 4-Col Full-Width Bottom Ribbon) */}
      <section className="hero-section border-b border-[var(--border-hairline)]">
        <div className="max-w-[1380px] mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left 5 cols: Optical Day-Night Stage + Black Spec Bar */}
            <div className="lg:col-span-5 bg-[#0B0E14] flex flex-col lg:border-r border-[var(--border-hairline)] order-2 lg:order-1">
              <HeroLightSimulator lang={lang} />
              <div className="grid grid-cols-3 border-t border-[#232D3D] bg-[#0B0E14] text-[#FFFFFF]">
                <div className="p-3.5 border-r border-[#232D3D]">
                  <div className="text-[11px] text-[#94A3B8]">{t.hero.specWidthLabel}</div>
                  <div className="font-mono-tabular text-[12px] font-semibold mt-0.5 text-[#2CE3F6]">
                    {t.hero.specWidthVal}
                  </div>
                </div>
                <div className="p-3.5 border-r border-[#232D3D]">
                  <div className="text-[11px] text-[#94A3B8]">{t.hero.specFabricLabel}</div>
                  <div className="font-mono-tabular text-[12px] font-semibold mt-0.5">
                    {t.hero.specFabricVal}
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="text-[11px] text-[#94A3B8]">{t.hero.specWarrantyLabel}</div>
                  <div className="font-mono-tabular text-[12px] font-semibold mt-0.5">
                    {t.hero.specWarrantyVal}
                  </div>
                </div>
              </div>
            </div>

            {/* Right 7 cols: Monumental Studio Typography + CTAs */}
            <div className="lg:col-span-7 px-4 sm:px-8 lg:px-10 py-10 lg:py-14 flex flex-col justify-between gap-8 order-1 lg:order-2 bg-[var(--bg-surface)]">
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="hero-eyebrow inline-flex items-center gap-2 font-mono-tabular text-[12px] font-semibold tracking-[0.06em] uppercase text-[var(--accent-brand)]">
                    <span className="w-2 h-2 bg-[var(--accent-logo)] inline-block" />
                    {t.hero.eyebrow}
                  </div>
                  <div className="hero-nearest inline-flex items-center gap-2 px-3 py-1.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[2px]">
                    <span className="w-2 h-2 bg-[var(--accent-logo)] inline-block" />
                    <span className="text-[12px] text-[var(--text-secondary)]">
                      {t.hero.nearestPrefix}
                    </span>
                    <span className="font-mono-tabular text-[12px] font-semibold text-[var(--text-primary)]">
                      {nearest
                        ? `${formatDateShort(nearest.date, lang)} · ${nearest.timeSlot.replace('-', '–')}`
                        : t.hero.nearestFallback}
                    </span>
                  </div>
                </div>

                <h1
                  className="hero-title font-semibold text-[var(--text-primary)] tracking-[-0.03em]"
                  style={{ fontSize: 'clamp(1.95rem, 3.4vw, 3.25rem)', lineHeight: 1.06 }}
                >
                  {t.hero.title}
                </h1>

                <p className="hero-subtitle text-[15px] sm:text-[17px] text-[var(--text-secondary)] max-w-[650px] leading-[1.6]">
                  {t.hero.subtitle}
                </p>
              </div>

              <div className="hero-cta space-y-4 pt-2 border-t border-[var(--border-hairline)]">
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="#booking"
                    className="btn-tactile h-12 px-6 bg-[var(--accent-brand)] text-[#FFFFFF] text-[14px] font-medium rounded-[2px] hover:bg-[var(--bg-invert)] hover:text-[var(--text-invert)] inline-flex items-center gap-2"
                  >
                    <CalendarCheck className="w-4 h-4" strokeWidth={1.5} />
                    {t.hero.ctaPrimary}
                  </a>
                  <a
                    href="#calculator"
                    className="btn-tactile h-12 px-5 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-[var(--text-primary)] text-[14px] font-medium rounded-[2px] hover:bg-[var(--bg-invert)] hover:text-[var(--text-invert)] inline-flex items-center gap-2"
                  >
                    <Calculator className="w-4 h-4" strokeWidth={1.5} />
                    {t.hero.ctaSecondary}
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-[12px] text-[var(--text-secondary)]">
                  <button
                    type="button"
                    onClick={() => setAssistantOpen(true)}
                    className="inline-flex items-center gap-1.5 hover:text-[var(--accent-brand)] transition-colors cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5 text-[var(--accent-brand)]" strokeWidth={1.5} />
                    {lang === 'uz' ? 'Yordamchi orqali tez tanlash' : 'Быстрый подбор с ассистентом'}
                  </button>
                  <span className="text-[var(--border-hairline)]">|</span>
                  <a
                    href={botUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-[var(--accent-brand)] transition-colors"
                  >
                    <Send className="w-3.5 h-3.5 text-[var(--accent-brand)]" strokeWidth={1.5} />
                    {lang === 'uz' ? 'Telegram orqali yozilish' : 'Записаться в Telegram'}
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Full-Span 4-Column Horizontal Advantage Ribbon */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
            {t.hero.highlights.map((item, idx) => (
              <div
                key={item.title}
                className="hero-ribbon-item p-5 border-b sm:border-b-0 sm:border-r last:border-r-0 border-[var(--border-hairline)] flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-[11px] font-semibold text-[var(--accent-brand)]">
                    0{idx + 1}
                  </span>
                  <Check className="w-4 h-4 text-[var(--accent-logo)]" strokeWidth={2} />
                </div>
                <div className="text-[14px] leading-[1.45]">
                  <div className="font-semibold text-[var(--text-primary)]">{item.title}</div>
                  <p className="text-[13px] text-[var(--text-secondary)] mt-1">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Infinite Black Studio Ticker Band */}
      <div className="bg-[#0B0E14] text-[#FFFFFF] border-b border-[#232D3D] overflow-hidden py-3 select-none">
        <div ref={marqueeRef} className="flex w-max whitespace-nowrap will-change-transform">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center">
              {marqueeItems.map((txt, i) => (
                <div key={`${dup}-${i}`} className="inline-flex items-center">
                  <span className="font-mono-tabular text-[12px] tracking-[0.12em] uppercase px-5 text-[#E2E8F0]">
                    {txt}
                  </span>
                  <span className="w-1.5 h-1.5 bg-[#2CE3F6] inline-block" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Section 01 / 04: Pinned Horizontal Architectural Showcase (Desktop) + Switchable Grid */}
      <section
        id="systems"
        ref={railSectionRef}
        className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] overflow-hidden"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 pt-10 lg:pt-12 pb-6">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
            <div>
              <div className="font-mono-tabular text-[12px] text-[var(--accent-brand)] tracking-[0.06em]">
                {t.catalog.sectionIndex}
              </div>
              <h2 className="text-[30px] sm:text-[34px] font-semibold tracking-[-0.025em] mt-1">
                {t.catalog.title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {catalogView === 'rail' && (
                <div className="hidden lg:flex items-center gap-3 px-3.5 py-2 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[2px]">
                  <span className="font-mono-tabular text-[12px] font-semibold text-[var(--accent-brand)]">
                    {String(activeRailNumber).padStart(2, '0')} / {String(totalGalleryCards).padStart(2, '0')}
                  </span>
                  <div className="w-24 h-1.5 bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--accent-logo)] transition-[width] duration-75"
                      style={{ width: `${Math.max(8, Math.round(railProgress * 100))}%` }}
                    />
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setCatalogView((v) => (v === 'rail' ? 'grid' : 'rail'));
                  window.setTimeout(() => ScrollTrigger.refresh(), 80);
                }}
                className="btn-tactile hidden lg:inline-flex items-center gap-2 h-9 px-3.5 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[12px] font-medium rounded-[2px] hover:bg-[var(--bg-invert)] hover:text-[var(--text-invert)] cursor-pointer"
              >
                {catalogView === 'rail' ? (
                  <>
                    <LayoutGrid className="w-3.5 h-3.5" strokeWidth={1.5} />
                    {lang === 'uz' ? 'Katak ko‘rinishi' : 'Показать сеткой'}
                  </>
                ) : (
                  <>
                    <MoveHorizontal className="w-3.5 h-3.5" strokeWidth={1.5} />
                    {lang === 'uz' ? 'Gorizontal galereya' : 'Горизонтальная галерея'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Horizontal Pinned Rail View */}
        {catalogView === 'rail' ? (
          <>
            <div className="hidden lg:block pb-10">
              <div
                ref={railTrackRef}
                className="flex border-t border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] will-change-transform pl-6"
              >
                {initialCatalogSystems.map((sys) => renderSystemCard(sys, 'rail'))}

                {/* SYS // 11 Consultation */}
                <div className="rail-card card-hover-lift shrink-0 w-[390px] border-r border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-6 flex flex-col justify-between">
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
                    className="btn-tactile mt-6 w-full h-10 bg-[var(--bg-invert)] text-[var(--text-invert)] text-[13px] font-medium rounded-[2px] hover:bg-[var(--accent-brand)] hover:text-[#FFFFFF] cursor-pointer"
                  >
                    {t.catalog.selectBtn}
                  </button>
                </div>

                {/* SYS // 12 Assistant */}
                <div className="rail-card card-hover-lift shrink-0 w-[390px] border-r border-[var(--border-hairline)] bg-[#0B0E14] text-[#FFFFFF] p-6 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="font-mono-tabular text-[12px] text-[#2CE3F6]">SYS // 12</div>
                    <Bot className="w-6 h-6 text-[#2CE3F6]" strokeWidth={1.5} />
                    <h3 className="text-[18px] font-semibold">
                      {lang === 'uz' ? 'Assistent bilan tanlash' : 'Подбор через ассистента'}
                    </h3>
                    <p className="text-[14px] text-[#94A3B8]">
                      {lang === 'uz'
                        ? 'Tuman va tizimni yozishma orqali tanlang — bir daqiqada bo‘sh vaqtni band qilamiz.'
                        : 'Напишите нужную систему и район — ассистент подскажет ориентир цены по прайсу и сразу запишет на замер.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAssistantOpen(true)}
                    className="btn-tactile mt-6 w-full h-10 bg-[#14A9CE] text-[#0B0E14] text-[13px] font-semibold rounded-[2px] hover:bg-[#2CE3F6] cursor-pointer"
                  >
                    {lang === 'uz' ? 'Assistentni ochish' : 'Открыть ассистента'}
                  </button>
                </div>
              </div>
            </div>

            {/* Mobile & Tablet Responsive Grid Fallback */}
            <div className="lg:hidden max-w-[1380px] mx-auto px-4 sm:px-6 pb-10">
              <div className="grid grid-cols-1 md:grid-cols-2 border-l border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                {initialCatalogSystems.map((sys) => renderSystemCard(sys, 'grid'))}
              </div>
            </div>
          </>
        ) : (
          /* Desktop Full Grid Mode */
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 pb-12">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-l border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]">
              {initialCatalogSystems.map((sys) => renderSystemCard(sys, 'grid'))}

              <div className="catalog-card card-hover-lift border-b border-r border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-6 flex flex-col justify-between">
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
                  className="btn-tactile mt-6 w-full h-10 bg-[var(--bg-invert)] text-[var(--text-invert)] text-[13px] font-medium rounded-[2px] hover:bg-[var(--accent-brand)] hover:text-[#FFFFFF] cursor-pointer"
                >
                  {t.catalog.selectBtn}
                </button>
              </div>

              <div className="catalog-card card-hover-lift border-b border-r border-[var(--border-hairline)] bg-[#0B0E14] text-[#FFFFFF] p-6 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="font-mono-tabular text-[12px] text-[#2CE3F6]">SYS // 12</div>
                  <Bot className="w-6 h-6 text-[#2CE3F6]" strokeWidth={1.5} />
                  <h3 className="text-[18px] font-semibold">
                    {lang === 'uz' ? 'Assistent bilan tanlash' : 'Подбор через ассистента'}
                  </h3>
                  <p className="text-[14px] text-[#94A3B8]">
                    {lang === 'uz'
                      ? 'Tuman va tizimni yozishma orqali tanlang — bir daqiqada bo‘sh vaqtni band qilamiz.'
                      : 'Напишите нужную систему и район — ассистент подскажет ориентир цены по прайсу и сразу запишет на замер.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAssistantOpen(true)}
                  className="btn-tactile mt-6 w-full h-10 bg-[#14A9CE] text-[#0B0E14] text-[13px] font-semibold rounded-[2px] hover:bg-[#2CE3F6] cursor-pointer"
                >
                  {lang === 'uz' ? 'Assistentni ochish' : 'Открыть ассистента'}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Calculator & Price List Studio Band */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-10 lg:py-12 space-y-6">
          <div
            id="calculator"
            className="reveal-block border border-[var(--border-strong)] bg-[var(--bg-canvas)]"
          >
            <div className="px-5 py-4 bg-[#0B0E14] text-[#FFFFFF] border-b border-[#232D3D] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Calculator className="w-4 h-4 text-[#2CE3F6]" strokeWidth={1.5} />
                <div>
                  <div className="text-[14px] font-semibold">
                    {lang === 'uz'
                      ? 'Narxni onlayn hisoblash kalkulyatori'
                      : 'Онлайн-калькулятор предварительной стоимости'}
                  </div>
                  <div className="font-mono-tabular text-[11px] text-[#94A3B8]">
                    {lang === 'uz'
                      ? 'Minimal hisob maydoni 1,0 m² · Yakuniy summa o‘lchovda aniqlanadi'
                      : 'Минимальная расчётная площадь 1,0 м² · Точную смету мастер фиксирует на замере'}
                  </div>
                </div>
              </div>
              <span className="font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[#2CE3F6]">
                CALC // LIVE
              </span>
            </div>

            <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-4">
                <label className="block text-[12px] text-[var(--text-secondary)] mb-1">
                  {lang === 'uz' ? 'Tizim turi' : 'Тип системы'}
                </label>
                <select
                  value={calcSystemId}
                  onChange={(e) => setCalcSystemId(e.target.value)}
                  className="w-full h-10 px-3 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] text-[14px] focus:outline-none focus:border-[var(--border-strong)]"
                >
                  {initialCatalogSystems.map((sys) => (
                    <option key={sys.id} value={sys.id}>
                      {sys.title[lang]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[12px] text-[var(--text-secondary)] mb-1">
                  {lang === 'uz' ? 'Kenglik (sm)' : 'Ширина (см)'}
                </label>
                <input
                  type="number"
                  min={20}
                  max={500}
                  value={calcWidthCm}
                  onChange={(e) => setCalcWidthCm(e.target.value)}
                  className="w-full h-10 px-3 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] font-mono-tabular text-[14px] focus:outline-none focus:border-[var(--border-strong)]"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[12px] text-[var(--text-secondary)] mb-1">
                  {lang === 'uz' ? 'Balandlik (sm)' : 'Высота (см)'}
                </label>
                <input
                  type="number"
                  min={20}
                  max={500}
                  value={calcHeightCm}
                  onChange={(e) => setCalcHeightCm(e.target.value)}
                  className="w-full h-10 px-3 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] font-mono-tabular text-[14px] focus:outline-none focus:border-[var(--border-strong)]"
                />
              </div>

              <div className="lg:col-span-1">
                <label className="block text-[12px] text-[var(--text-secondary)] mb-1">
                  {lang === 'uz' ? 'Soni' : 'Шт.'}
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={calcQty}
                  onChange={(e) => setCalcQty(e.target.value)}
                  className="w-full h-10 px-3 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] font-mono-tabular text-[14px] focus:outline-none focus:border-[var(--border-strong)]"
                />
              </div>

              <div className="lg:col-span-3 flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-2 pt-2 lg:pt-0">
                <div className="lg:text-right">
                  <div className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">
                    {lang === 'uz' ? 'Hisob maydoni:' : 'Расчётная площадь:'} {totalAreaSqm} m²
                  </div>
                  <div className="font-mono-tabular text-[18px] font-semibold text-[var(--accent-brand)]">
                    {estimatedTotalUzs > 0
                      ? `${lang === 'uz' ? '' : 'от '}${formatUzs(estimatedTotalUzs)}${lang === 'uz' ? ' dan' : ''}`
                      : selectedCalcSys?.priceLabel?.[lang] || '—'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleApplyCalcToBooking}
                  className="btn-tactile w-full h-10 px-4 bg-[var(--accent-brand)] text-[#FFFFFF] text-[13px] font-medium rounded-[2px] hover:bg-[var(--bg-invert)] hover:text-[var(--text-invert)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>{lang === 'uz' ? 'Hisob bilan yozilish' : 'Заказать с этим расчётом'}</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </div>

          <PriceListPanel lang={lang} />
        </div>
      </section>

      {/* Section 02 / 04: Interactive Architectural Blueprint Workbench (5 / 7 Asymmetric Split) */}
      <section
        id="mounting"
        className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="reveal-block flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-[var(--border-hairline)]">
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

          <div className="reveal-block grid grid-cols-1 lg:grid-cols-12 border border-t-0 border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {/* Left 5 cols: 4 Interactive Mount Selector Rows */}
            <div className="lg:col-span-5 divide-y divide-[var(--border-hairline)] lg:border-r border-[var(--border-hairline)]">
              {t.mounting.items.map((item) => {
                const isSelected = activeMount === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveMount(item.id)}
                    className={`w-full text-left p-5 transition-colors cursor-pointer flex items-start justify-between gap-4 ${
                      isSelected
                        ? 'bg-[#0B0E14] text-[#FFFFFF]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`font-mono-tabular text-[12px] font-semibold ${
                            isSelected ? 'text-[#2CE3F6]' : 'text-[var(--accent-brand)]'
                          }`}
                        >
                          {item.index}
                        </span>
                        <span
                          className={`font-mono-tabular text-[11px] px-2 py-0.5 border rounded-[2px] ${
                            isSelected
                              ? 'border-[#232D3D] bg-[#161A22] text-[#E2E8F0]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {item.tolerance}
                        </span>
                      </div>
                      <div className="text-[16px] font-semibold">{item.title}</div>
                      <p
                        className={`text-[13px] leading-snug ${
                          isSelected ? 'text-[#94A3B8]' : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {item.pros}
                      </p>
                    </div>
                    <ArrowRight
                      className={`w-4 h-4 shrink-0 mt-1 transition-transform ${
                        isSelected ? 'text-[#2CE3F6] translate-x-0.5' : 'text-[var(--text-secondary)]'
                      }`}
                      strokeWidth={1.5}
                    />
                  </button>
                );
              })}
            </div>

            {/* Right 7 cols: Live Animated CAD Blueprint Stage */}
            <div
              ref={mountStageRef}
              className="lg:col-span-7 p-6 lg:p-8 flex flex-col justify-between gap-6 bg-[var(--bg-surface)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[var(--accent-brand)]">
                    BLUEPRINT // {currentMountItem.index}
                  </div>
                  <h3 className="text-[20px] font-semibold text-[var(--text-primary)] mt-0.5">
                    {currentMountItem.title}
                  </h3>
                </div>
                <span className="font-mono-tabular text-[12px] px-3 py-1 bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-[var(--text-primary)] rounded-[2px]">
                  {t.mounting.toleranceLabel}: {currentMountItem.tolerance}
                </span>
              </div>

              <MountSchematicSvg type={activeMount} large />

              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[var(--border-hairline)]">
                <p className="text-[14px] text-[var(--text-secondary)] max-w-[420px]">
                  {currentMountItem.pros}
                </p>
                <a
                  href="#booking"
                  className="btn-tactile h-9 px-4 bg-[var(--bg-invert)] text-[var(--text-invert)] text-[12px] font-medium rounded-[2px] hover:bg-[var(--accent-brand)] hover:text-[#FFFFFF] inline-flex items-center gap-1.5"
                >
                  {lang === 'uz' ? 'O‘lchovda aniqlash' : 'Уточнить на замере'}
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 03 / 04: High-Contrast Dark/Light Split Booking Atelier */}
      <section
        id="booking"
        className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="reveal-block flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-[var(--border-hairline)]">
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

          <div className="reveal-block grid grid-cols-1 lg:grid-cols-12 border border-t-0 border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {/* Left column (Black Atelier Schedule Panel): Date picker + Live Slots */}
            <div className="lg:col-span-5 p-6 bg-[#0B0E14] text-[#FFFFFF] space-y-6 lg:border-r border-b lg:border-b-0 border-[#232D3D]">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="text-[13px] font-semibold uppercase tracking-[0.04em] text-[#FFFFFF]">
                    {t.booking.stepDateLabel}
                  </div>
                  <button
                    type="button"
                    onClick={() => setAssistantOpen(true)}
                    className="text-[12px] font-medium text-[#2CE3F6] hover:text-[#FFFFFF] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5" strokeWidth={1.5} />
                    {lang === 'uz' ? 'Assistent orqali' : 'Через ассистента'}
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
                        className={`btn-tactile p-2.5 text-left border rounded-[2px] ${
                          isSelected
                            ? 'bg-[#14A9CE] text-[#0B0E14] border-[#2CE3F6]'
                            : disabled
                              ? 'bg-[#11161F] text-[#475569] border-[#232D3D] opacity-50 cursor-not-allowed'
                              : 'bg-[#11161F] text-[#FFFFFF] border-[#232D3D] hover:border-[#2CE3F6] cursor-pointer'
                        }`}
                      >
                        <div className="font-mono-tabular text-[12px] font-semibold">
                          {formatDateShort(d.date, lang)}
                        </div>
                        <div
                          className={`font-mono-tabular text-[11px] mt-0.5 ${
                            isSelected ? 'text-[#0B0E14] font-semibold' : 'text-[#2CE3F6]'
                          }`}
                        >
                          {d.isDayClosed
                            ? t.booking.dayClosedNote
                            : openCount === 0
                              ? t.booking.slotBusy
                              : `${openCount} ${lang === 'uz' ? "bo'sh" : 'своб.'}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[13px] font-semibold uppercase tracking-[0.04em] text-[#FFFFFF] mb-3">
                  {t.booking.stepSlotLabel}
                </div>
                {currentDayData?.isDayClosed ? (
                  <div className="p-4 border border-[#232D3D] bg-[#11161F] text-[13px] text-[#94A3B8]">
                    {t.booking.dayClosedNote}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(currentDayData?.slots || []).map((slot) => {
                      const isSelected = selectedSlot === slot.timeSlot;
                      return (
                        <button
                          key={slot.timeSlot}
                          type="button"
                          disabled={!slot.isAvailable}
                          onClick={() => {
                            setSelectedSlot(slot.timeSlot);
                            setCreatedBooking(null);
                          }}
                          className={`btn-tactile h-11 px-3 border rounded-[2px] flex items-center justify-between ${
                            isSelected
                              ? 'bg-[#2CE3F6] text-[#0B0E14] border-[#2CE3F6]'
                              : !slot.isAvailable
                                ? 'bg-[#11161F] text-[#475569] border-[#232D3D] line-through opacity-50 cursor-not-allowed'
                                : 'bg-[#11161F] text-[#FFFFFF] border-[#232D3D] hover:border-[#2CE3F6] cursor-pointer'
                          }`}
                        >
                          <span className="font-mono-tabular text-[13px] font-medium">
                            {slot.timeSlot.replace('-', '–')}
                          </span>
                          <span className="font-mono-tabular text-[11px]">
                            {slot.isAvailable
                              ? `${t.booking.slotFree} (${slot.remaining})`
                              : t.booking.slotBusy}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="p-4 bg-[#11161F] border border-[#232D3D] flex flex-col gap-3">
                <div>
                  <div className="text-[13px] font-semibold text-[#FFFFFF]">
                    {t.booking.botFastTrackTitle}
                  </div>
                  <p className="text-[12px] text-[#94A3B8] mt-0.5">
                    {t.booking.botFastTrackDesc}
                  </p>
                </div>
                <a
                  href={botUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-tactile h-9 px-3.5 border border-[#2CE3F6] bg-transparent text-[#2CE3F6] text-[12px] font-medium rounded-[2px] hover:bg-[#2CE3F6] hover:text-[#0B0E14] inline-flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                  {t.booking.botFastTrackBtn}
                </a>
              </div>
            </div>

            {/* Right column (7 cols): Clean Form / Confirmation */}
            <div className="lg:col-span-7 p-6 lg:p-8 bg-[var(--bg-surface)]">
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
                    <p className="text-[14px] text-[var(--text-secondary)]">
                      {t.booking.successBody}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <a
                      href={createdBooking.telegramDeeplink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-tactile w-full h-11 px-5 bg-[var(--accent-brand)] text-[#FFFFFF] text-[14px] font-medium rounded-[2px] hover:bg-[var(--bg-invert)] hover:text-[var(--text-invert)] flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" strokeWidth={1.5} />
                      {t.booking.successTgBtn}
                    </a>
                    <button
                      type="button"
                      onClick={() => setCreatedBooking(null)}
                      className="btn-tactile w-full h-10 border border-[var(--border-hairline)] text-[13px] font-medium rounded-[2px] hover:border-[var(--border-strong)] cursor-pointer"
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
                        className="w-full h-10 px-3 bg-[var(--bg-canvas)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] text-[14px] focus:outline-none focus:border-[var(--border-strong)]"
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
                        className="w-full h-10 px-3 bg-[var(--bg-canvas)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] font-mono-tabular text-[14px] focus:outline-none focus:border-[var(--border-strong)]"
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
                        className="w-full h-10 px-2.5 bg-[var(--bg-canvas)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] text-[14px] focus:outline-none focus:border-[var(--border-strong)]"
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
                        onChange={(e) => setProductInterest(e.target.value)}
                        className="w-full h-10 px-2.5 bg-[var(--bg-canvas)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] text-[14px] focus:outline-none focus:border-[var(--border-strong)]"
                      >
                        {initialCatalogSystems.map((sys) => (
                          <option key={sys.id} value={sys.id}>
                            {sys.title[lang]}
                          </option>
                        ))}
                        <option value="consultation">
                          {PRODUCT_LABELS.consultation[lang]}
                        </option>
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
                      className="w-full h-10 px-3 bg-[var(--bg-canvas)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] text-[14px] focus:outline-none focus:border-[var(--border-strong)]"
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
                      className="w-full h-10 px-3 bg-[var(--bg-canvas)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] text-[14px] focus:outline-none focus:border-[var(--border-strong)]"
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
                    className="btn-tactile w-full h-11 bg-[var(--accent-brand)] text-[#FFFFFF] text-[14px] font-medium rounded-[2px] hover:bg-[var(--bg-invert)] hover:text-[var(--text-invert)] disabled:opacity-50 cursor-pointer"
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
        className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="reveal-block flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-[var(--border-hairline)]">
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

          <div className="reveal-block grid grid-cols-1 md:grid-cols-3 border-l border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <div className="card-hover-lift border-r border-b border-[var(--border-hairline)] p-6 space-y-2.5 bg-[var(--bg-surface)]">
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

            <div className="card-hover-lift border-r border-b border-[var(--border-hairline)] p-6 space-y-2.5 bg-[var(--bg-surface)]">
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

            <div className="card-hover-lift border-r border-b border-[var(--border-hairline)] p-6 space-y-2.5 bg-[var(--bg-surface)]">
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
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-10">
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
        onBookingCreated={() => refreshSlots(selectedDate)}
      />
    </div>
  );
}
