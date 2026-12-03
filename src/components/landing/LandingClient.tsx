'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Calculator,
  CalendarCheck,
  Check,
  ChevronDown,
  Clock,
  Info,
  MapPin,
  Minus,
  Moon,
  Phone,
  Plus,
  Send,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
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

type SectionId = 'hero' | 'systems' | 'calculator' | 'mounting' | 'booking';
type CatalogFilter = 'all' | 'zebra' | 'roller' | 'special';

function matchesFilter(sys: CatalogSystemDTO, filter: CatalogFilter): boolean {
  if (filter === 'all') return true;
  const hay = `${sys.id} ${sys.title.ru} ${sys.title.uz}`.toLowerCase();
  if (filter === 'zebra') {
    return hay.includes('combo') || hay.includes('день') || hay.includes('double') || hay.includes('tulle');
  }
  if (filter === 'roller') {
    return hay.includes('rollo') || hay.includes('рулон') || hay.includes('mini') || hay.includes('cassette') || hay.includes('photo');
  }
  return hay.includes('plisse') || hay.includes('плиссе') || hay.includes('vertical') || hay.includes('horizontal') || hay.includes('вертик') || hay.includes('горизонт');
}

export function LandingClient({
  initialDays,
  initialNearest,
  initialCatalogSystems,
  botUsername,
  storeInfo,
}: LandingClientProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const marqueeRef = useRef<HTMLDivElement>(null);
  const spotlightPhotoRef = useRef<HTMLImageElement>(null);
  const spotlightWipeRef = useRef<HTMLDivElement>(null);
  const mountStageRef = useRef<HTMLDivElement>(null);
  const calcCounterRef = useRef<HTMLSpanElement>(null);
  const prevCalcValRef = useRef<number>(0);

  const [lang, setLang] = useState<ClientLanguage>('ru');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [days, setDays] = useState<DaySlotsResult[]>(initialDays);
  const [nearest, setNearest] = useState(initialNearest);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const [activeSection, setActiveSection] = useState<SectionId>('hero');
  const [activeHighlight, setActiveHighlight] = useState<number>(0);

  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>('all');
  const [activeSystemId, setActiveSystemId] = useState<string>(
    initialCatalogSystems[0]?.id || 'combo'
  );
  const [showSpotlightSpecs, setShowSpotlightSpecs] = useState(false);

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
  const [calcWidthCm, setCalcWidthCm] = useState<number>(160);
  const [calcHeightCm, setCalcHeightCm] = useState<number>(180);
  const [calcQty, setCalcQty] = useState<number>(1);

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

  const filteredSystems = useMemo(() => {
    const list = initialCatalogSystems.filter((s) => matchesFilter(s, catalogFilter));
    return list.length > 0 ? list : initialCatalogSystems;
  }, [initialCatalogSystems, catalogFilter]);

  const activeSystem =
    filteredSystems.find((s) => s.id === activeSystemId) ||
    filteredSystems[0] ||
    initialCatalogSystems[0];

  useEffect(() => {
    if (filteredSystems.length > 0 && !filteredSystems.some((s) => s.id === activeSystemId)) {
      setActiveSystemId(filteredSystems[0].id);
    }
  }, [filteredSystems, activeSystemId]);

  // Master GSAP Architectural Choreography: Hero Aperture, Velocity Marquee, Scrubbed Ghost Type & Section Compass
  useEffect(() => {
    if (!rootRef.current) return;
    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia();
    let marqueeTween: gsap.core.Tween | null = null;
    let velocityResetTimer: number | undefined;

    const ctx = gsap.context(() => {
      // Section tracking (active even when reduced motion is preferred)
      const sections: SectionId[] = ['hero', 'systems', 'calculator', 'mounting', 'booking'];
      sections.forEach((secId) => {
        const el = document.getElementById(secId);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: 'top 48%',
          end: 'bottom 48%',
          onEnter: () => setActiveSection(secId),
          onEnterBack: () => setActiveSection(secId),
        });
      });

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // 1. Scroll Progress Hairline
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

        // 2. Hero Multi-Stage Choreography (10-slat shutter aperture + clip-path split text wave)
        const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        heroTl
          .addLabel('aperture', 0)
          .fromTo(
            '.hero-shutter-slat',
            { scaleY: 1 },
            {
              scaleY: 0,
              duration: 0.62,
              stagger: { amount: 0.34, from: 'edges' },
              ease: 'power4.inOut',
            },
            'aperture'
          )
          .addLabel('editorial', 0.04)
          .from('.hero-eyebrow', { opacity: 0, x: -16, duration: 0.45 }, 'editorial')
          .from('.hero-nearest-pill', { opacity: 0, x: 12, duration: 0.45 }, 'editorial+=0.05')
          .fromTo(
            '.hero-title-reveal',
            { clipPath: 'inset(0 0 100% 0)', y: 24, opacity: 0 },
            { clipPath: 'inset(0 0 0% 0)', y: 0, opacity: 1, duration: 0.72, ease: 'power4.out' },
            'editorial+=0.06'
          )
          .from('.hero-subtitle', { opacity: 0, y: 14, duration: 0.5 }, 'editorial+=0.18')
          .from('.hero-cta', { opacity: 0, y: 14, duration: 0.48 }, 'editorial+=0.24')
          .from(
            '.hero-chip-item',
            { opacity: 0, y: 12, duration: 0.42, stagger: 0.055 },
            'editorial+=0.3'
          );

        // 3. Scrubbed Depth Parallax on Hero Window Image
        gsap.fromTo(
          '.hero-photo-parallax',
          { yPercent: -4 },
          {
            yPercent: 6,
            ease: 'none',
            scrollTrigger: {
              trigger: '#hero',
              start: 'top top',
              end: 'bottom top',
              scrub: 0.7,
            },
          }
        );

        // 4. Scroll-Velocity Reactive Infinite Marquee
        if (marqueeRef.current) {
          marqueeTween = gsap.to(marqueeRef.current, {
            xPercent: -50,
            duration: 24,
            ease: 'none',
            repeat: -1,
          });

          ScrollTrigger.create({
            trigger: rootRef.current,
            start: 'top top',
            end: 'bottom bottom',
            onUpdate: (self) => {
              if (!marqueeTween) return;
              const vel = Math.min(3.4, 1 + Math.abs(self.getVelocity()) / 900);
              gsap.to(marqueeTween, { timeScale: vel, duration: 0.22, overwrite: 'auto' });
              window.clearTimeout(velocityResetTimer);
              velocityResetTimer = window.setTimeout(() => {
                if (marqueeTween) {
                  gsap.to(marqueeTween, { timeScale: 1, duration: 0.7, ease: 'power2.out' });
                }
              }, 140);
            },
          });
        }

        // 5. Ghosted Architectural Typography Scrubbed Drift across Catalog
        gsap.fromTo(
          '.systems-ghost-word',
          { xPercent: 8 },
          {
            xPercent: -14,
            ease: 'none',
            scrollTrigger: {
              trigger: '#systems',
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.8,
            },
          }
        );

        // 6. Precision Reveal Blocks + Hairline Dividers Drawing on Scroll
        gsap.utils.toArray<HTMLElement>('.reveal-block').forEach((el) => {
          gsap.from(el, {
            opacity: 0,
            y: 24,
            duration: 0.62,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 87%',
              once: true,
            },
          });
        });

        gsap.utils.toArray<HTMLElement>('.draw-rule-x').forEach((line) => {
          gsap.from(line, {
            scaleX: 0,
            transformOrigin: 'left center',
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: line,
              start: 'top 90%',
              once: true,
            },
          });
        });
      });
    }, rootRef);

    return () => {
      window.clearTimeout(velocityResetTimer);
      ctx.revert();
      mm.revert();
    };
  }, []);

  // Kinetic Louver Shutter Wipe & Scale Settle on Catalog Spotlight Change
  useEffect(() => {
    if (!spotlightPhotoRef.current || !spotlightWipeRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const tl = gsap.timeline();
    tl.fromTo(
      spotlightWipeRef.current,
      { scaleX: 1, transformOrigin: 'right center' },
      { scaleX: 0, duration: 0.48, ease: 'power4.inOut' }
    ).fromTo(
      spotlightPhotoRef.current,
      { scale: 1.09, filter: 'contrast(1.06)' },
      { scale: 1, filter: 'contrast(1)', duration: 0.6, ease: 'power3.out' },
      0.04
    );

    return () => {
      tl.kill();
    };
  }, [activeSystem?.id]);

  // Multi-Stage CAD Blueprint Draw + Laser Scanline Sweep on Mounting Switch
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
            // Skip geometry without length
          }
        });
        gsap.to(lines, {
          strokeDashoffset: 0,
          duration: 0.65,
          stagger: 0.035,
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

      gsap.fromTo(
        '.mount-laser-scan',
        { yPercent: -10, opacity: 0.85 },
        { yPercent: 110, opacity: 0, duration: 0.85, ease: 'power2.inOut' }
      );
    }, mountStageRef);

    return () => ctx.revert();
  }, [activeMount]);

  const selectedCalcSys =
    initialCatalogSystems.find((s) => s.id === calcSystemId) || initialCatalogSystems[0];
  const parsedW = Math.max(35, Math.min(400, Number(calcWidthCm) || 35));
  const parsedH = Math.max(40, Math.min(400, Number(calcHeightCm) || 40));
  const parsedQty = Math.max(1, Math.min(30, Math.round(Number(calcQty) || 1)));
  const unitAreaSqm = Math.max(1, Number(((parsedW / 100) * (parsedH / 100)).toFixed(2)));
  const totalAreaSqm = Number((unitAreaSqm * parsedQty).toFixed(2));
  const estimatedTotalUzs =
    selectedCalcSys && selectedCalcSys.pricePerSqmUzs > 0
      ? Math.round(totalAreaSqm * selectedCalcSys.pricePerSqmUzs)
      : 0;

  // GSAP Rolling Numeric Counter for Live Calculator Price
  useEffect(() => {
    const el = calcCounterRef.current;
    if (!el || estimatedTotalUzs <= 0) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = formatUzs(estimatedTotalUzs);
      prevCalcValRef.current = estimatedTotalUzs;
      return;
    }

    const proxy = { val: prevCalcValRef.current || estimatedTotalUzs };
    const tween = gsap.to(proxy, {
      val: estimatedTotalUzs,
      duration: 0.42,
      ease: 'power2.out',
      onUpdate: () => {
        if (calcCounterRef.current) {
          calcCounterRef.current.textContent = formatUzs(Math.round(proxy.val));
        }
      },
      onComplete: () => {
        prevCalcValRef.current = estimatedTotalUzs;
      },
    });

    return () => {
      tween.kill();
    };
  }, [estimatedTotalUzs]);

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

  function scrollToSection(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }

  function handleApplyCalcToBooking() {
    if (!selectedCalcSys) return;
    setProductInterest(selectedCalcSys.id);
    const estText = estimatedTotalUzs > 0 ? ` (~${formatUzs(estimatedTotalUzs)})` : '';
    const noteText =
      lang === 'uz'
        ? `Onlayn hisob: ${selectedCalcSys.title.uz}, ${parsedW}×${parsedH} sm, ${parsedQty} dona${estText}`
        : `Расчёт: ${selectedCalcSys.title.ru}, ${parsedW}×${parsedH} см, ${parsedQty} шт.${estText}`;
    setClientNote(noteText);
    scrollToSection('booking');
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
    scrollToSection('booking');
  }

  async function handleSubmitBooking(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!selectedDate || !selectedSlot) {
      setSubmitError(
        lang === 'uz'
          ? "Iltimos, bo'sh sana va vaqtni tanlang."
          : 'Выберите свободную дату и слот.'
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

  const t = LANDING_COPY[lang];
  const currentDayData = days.find((d) => d.date === selectedDate);
  const currentMountItem =
    t.mounting.items.find((m) => m.id === activeMount) || t.mounting.items[0];
  const botUrl = `https://t.me/${botUsername}`;

  const marqueeItems =
    lang === 'uz'
      ? [
          'COMBO.UZ ATELIER',
          'TOSHKENT',
          '24 SOATDA TASHRIF',
          '1–4 KUNDA TAYYOR',
          'KOMBO KUN-TUN',
          'ROLLO • TYUL • PLISSE',
          '24 OY KAFOLAT',
        ]
      : [
          'COMBO.UZ ATELIER',
          'ТАШКЕНТ',
          'ВЫЕЗД 24 ЧАСА',
          'ИЗГОТОВЛЕНИЕ 1–4 ДНЯ',
          'КОМБО ДЕНЬ-НОЧЬ',
          'РОЛЛО • ТЮЛЬ • ПЛИССЕ',
          'ГАРАНТИЯ 24 МЕСЯЦА',
        ];

  const compassItems: { id: SectionId; index: string; label: string }[] = [
    { id: 'hero', index: '00', label: lang === 'uz' ? 'Bosh' : 'Старт' },
    { id: 'systems', index: '01', label: t.nav.systems },
    { id: 'calculator', index: '02', label: t.nav.calculator },
    { id: 'mounting', index: '03', label: t.nav.mounting },
    { id: 'booking', index: '04', label: t.nav.booking },
  ];

  // Dynamic proportional CAD dimensions for Calculator visual preview
  const cadMaxDim = Math.max(parsedW, parsedH, 100);
  const cadFrameW = Math.round(52 + (parsedW / cadMaxDim) * 104);
  const cadFrameH = Math.round(48 + (parsedH / cadMaxDim) * 86);
  const cadX = Math.round((200 - cadFrameW) / 2);
  const cadY = Math.round((160 - cadFrameH) / 2);
  const cadSlats = Math.max(4, Math.floor(cadFrameH / 14));

  return (
    <div ref={rootRef} className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Architectural Obsidian Glass Header + Telemetry Rail */}
      <header className="sticky top-0 z-40 bg-[#070A0F]/84 backdrop-blur-xl text-[#FFFFFF] border-b border-white/10">
        {/* Top Micro Telemetry Rail */}
        <div className="hidden sm:flex items-center justify-between max-w-[1380px] mx-auto px-4 sm:px-6 h-7 border-b border-white/[0.07] font-mono-tabular text-[10px] tracking-[0.09em] uppercase text-[#94A3B8]">
          <div className="inline-flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2CE3F6] animate-pulse" />
            <span>COMBO.UZ // ATELIER · ТАШКЕНТ UTC+5</span>
          </div>
          <div className="flex items-center gap-4">
            <span>{lang === 'uz' ? '24 SOATDA TASHRIF · 1–4 KUN' : '24Ч ВЫЕЗД · 1–4 ДНЯ ЦЕХ'}</span>
            <a
              href={`tel:${storeInfo.phone.replace(/\s+/g, '')}`}
              className="text-[#2CE3F6] hover:text-[#FFFFFF] transition-colors font-semibold"
            >
              {storeInfo.phone}
            </a>
          </div>
        </div>

        {/* Main Navigation Bar */}
        <div className="max-w-[1380px] mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <a href="#hero" className="inline-flex items-center gap-3 shrink-0 group">
            <img
              src="/images/logo-dark.png"
              alt="COMBO.UZ"
              className="h-9 sm:h-10 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.03]"
            />
          </a>

          {/* Centered Framed Pill Dock */}
          <nav className="hidden md:flex items-center gap-1 p-1 bg-[#0B0E14]/90 border border-[#232D3D] rounded-[2px]">
            {compassItems.slice(1).map((item) => {
              const active = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`px-3 py-1.5 text-[12px] font-medium rounded-[2px] inline-flex items-center gap-1.5 transition-all ${
                    active
                      ? 'bg-[#14A9CE] text-[#0B0E14] font-semibold'
                      : 'text-[#CBD5E1] hover:text-[#FFFFFF] hover:bg-white/[0.05]'
                  }`}
                >
                  <span
                    className={`font-mono-tabular text-[10px] ${
                      active ? 'text-[#0B0E14]' : 'text-[#2CE3F6]'
                    }`}
                  >
                    {item.index}
                  </span>
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>

          {/* Right Controls & High-Contrast CTA */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="btn-tactile w-9 h-8 flex items-center justify-center border border-[#232D3D] bg-[#0B0E14]/80 text-[#E2E8F0] hover:border-[#2CE3F6] hover:text-[#2CE3F6] rounded-[2px] cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>

            <div className="flex items-center border border-[#232D3D] bg-[#0B0E14]/80 rounded-[2px]">
              <button
                type="button"
                onClick={() => switchLanguage('ru')}
                className={`px-2.5 h-8 font-mono-tabular text-[12px] font-medium cursor-pointer border-b-2 tab-underline-transition ${
                  lang === 'ru'
                    ? 'border-[#2CE3F6] text-[#FFFFFF]'
                    : 'border-transparent text-[#94A3B8] hover:text-[#FFFFFF]'
                }`}
              >
                RU
              </button>
              <div className="w-[1px] h-4 bg-[#232D3D]" />
              <button
                type="button"
                onClick={() => switchLanguage('uz')}
                className={`px-2.5 h-8 font-mono-tabular text-[12px] font-medium cursor-pointer border-b-2 tab-underline-transition ${
                  lang === 'uz'
                    ? 'border-[#2CE3F6] text-[#FFFFFF]'
                    : 'border-transparent text-[#94A3B8] hover:text-[#FFFFFF]'
                }`}
              >
                UZ
              </button>
            </div>

            <a
              href="#booking"
              className="btn-tactile hidden sm:inline-flex items-center gap-1.5 h-9 px-4 bg-[#14A9CE] text-[#0B0E14] text-[12px] font-semibold rounded-[2px] hover:bg-[#2CE3F6] shadow-[0_0_20px_-6px_rgba(44,227,246,0.55)]"
            >
              <span>{t.nav.cta}</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
            </a>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="scroll-progress-bar h-[2px] w-full bg-[#2CE3F6] origin-left scale-x-0"
        />
      </header>

      {/* HERO: Full-Bleed Auto-Playing Muted Looped Background Video + Glass Architectural Atelier */}
      <section
        id="hero"
        className="relative min-h-[calc(100vh-5.75rem)] flex items-center overflow-hidden bg-[#06080D] text-[#FFFFFF] border-b border-[#232D3D]"
      >
        {/* Background Video Canvas (Muted, Looped, No Controls, Full-Bleed 9:16 Cover) */}
        <div aria-hidden="true" className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none">
          <img
            src="/images/hero-combo.jpg"
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="hero-photo-parallax absolute inset-0 will-change-transform">
            <iframe
              src="https://www.youtube.com/embed/LPNntFyBuTo?autoplay=1&mute=1&controls=0&loop=1&playlist=LPNntFyBuTo&playsinline=1&rel=0&disablekb=1&fs=0&modestbranding=1&iv_load_policy=3"
              title="COMBO.UZ architectural showcase video"
              allow="autoplay; encrypted-media; picture-in-picture"
              tabIndex={-1}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[max(100%,72vh)] aspect-[9/16] scale-[1.1] border-0 pointer-events-none"
            />
          </div>

          {/* Cinematic Directional Gradient Scrim (Right Side Open for Video Clarity!) */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#05070C]/88 via-[#070A10]/45 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#05070C]/45 via-transparent to-[#05070C]/65" />
        </div>

        {/* Kinetic 10-Slat Architectural Aperture Shutter Reveal Overlay across Entire Hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 grid grid-rows-10"
        >
          {Array.from({ length: 10 }).map((_, i) => (
            <div
              key={i}
              className="hero-shutter-slat w-full h-full bg-[#06080D] border-b border-[#18202C] origin-top scale-y-0"
            />
          ))}
        </div>

        {/* Subtle HUD Viewfinder Tag Top Corners */}
        <div
          aria-hidden="true"
          className="hidden lg:flex items-center justify-between absolute top-4 inset-x-6 z-20 pointer-events-none font-mono-tabular text-[10px] tracking-[0.1em] uppercase text-[#94A3B8]"
        >
          <span>41.31°N · 69.27°E // STUDIO CAM</span>
          <span className="inline-flex items-center gap-1.5 text-[#2CE3F6]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2CE3F6]" />
            AMBIENT SHOWREEL
          </span>
        </div>

        {/* Foreground Content Grid (Left Editorial Stage + Completely Unobstructed Right Video Canvas) */}
        <div className="relative z-20 max-w-[1380px] mx-auto w-full px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <div className="hero-eyebrow inline-flex items-center gap-2 px-3 py-1 bg-[#0B0E14]/75 backdrop-blur-md border border-[#2CE3F6]/40 font-mono-tabular text-[11px] font-semibold tracking-[0.08em] uppercase text-[#2CE3F6] rounded-[2px]">
                  <span className="w-2 h-2 bg-[#2CE3F6] inline-block" />
                  {t.hero.eyebrow}
                </div>

                <a
                  href="#booking"
                  className="hero-nearest-pill inline-flex items-center gap-2 px-3 py-1 bg-[#0B0E14]/75 backdrop-blur-md border border-white/15 hover:border-[#2CE3F6] rounded-[2px] text-[11px] transition-colors"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2CE3F6]" />
                  <span className="text-[#94A3B8]">{t.hero.nearestPrefix}</span>
                  <span className="font-mono-tabular font-semibold text-[#FFFFFF]">
                    {nearest
                      ? `${formatDateShort(nearest.date, lang)} · ${nearest.timeSlot.replace('-', '–')}`
                      : t.hero.nearestFallback}
                  </span>
                </a>
              </div>

              <h1
                className="hero-title-reveal font-semibold text-[#FFFFFF] tracking-[-0.035em] drop-shadow-[0_2px_18px_rgba(0,0,0,0.45)]"
                style={{ fontSize: 'clamp(2.1rem, 3.95vw, 3.65rem)', lineHeight: 1.04 }}
              >
                {t.hero.title}
              </h1>

              <p className="hero-subtitle text-[15px] sm:text-[18px] text-[#E2E8F0] font-medium max-w-[580px]">
                {t.hero.subtitle}
              </p>

              {/* Glowing Primary & Translucent Glass Secondary CTAs */}
              <div className="hero-cta flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#booking"
                  className="btn-tactile h-12 px-6 bg-[#14A9CE] text-[#0B0E14] text-[14px] font-semibold rounded-[2px] hover:bg-[#2CE3F6] shadow-[0_8px_28px_-8px_rgba(44,227,246,0.65)] inline-flex items-center gap-2"
                >
                  <CalendarCheck className="w-4 h-4" strokeWidth={1.7} />
                  {t.hero.ctaPrimary}
                </a>
                <a
                  href="#calculator"
                  className="btn-tactile h-12 px-5 bg-[#0B0E14]/75 backdrop-blur-md border border-white/25 text-[#FFFFFF] text-[14px] font-medium rounded-[2px] hover:border-[#2CE3F6] hover:text-[#2CE3F6] inline-flex items-center gap-2"
                >
                  <Calculator className="w-4 h-4" strokeWidth={1.5} />
                  {t.hero.ctaSecondary}
                </a>
              </div>

              {/* Translucent 4-Chip Interactive Advantage Dock */}
              <div className="pt-4 space-y-2.5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {t.hero.highlights.map((item, idx) => {
                    const active = activeHighlight === idx;
                    return (
                      <button
                        key={item.short}
                        type="button"
                        onMouseEnter={() => setActiveHighlight(idx)}
                        onClick={() => setActiveHighlight(idx)}
                        className={`hero-chip-item text-left px-3 py-2 border backdrop-blur-md rounded-[2px] transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#14A9CE] text-[#0B0E14] border-[#2CE3F6]'
                            : 'bg-[#0B0E14]/72 text-[#FFFFFF] border-white/15 hover:border-[#2CE3F6]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono-tabular">
                          <span className={active ? 'text-[#0B0E14] font-semibold' : 'text-[#2CE3F6]'}>
                            0{idx + 1}
                          </span>
                          <Check
                            className={`w-3 h-3 ${active ? 'text-[#0B0E14]' : 'text-[#2CE3F6]'}`}
                            strokeWidth={2}
                          />
                        </div>
                        <div className="text-[12px] font-semibold mt-0.5 truncate">
                          {item.short}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Single Crisp Glass Detail Line */}
                <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 bg-[#0B0E14]/76 backdrop-blur-md border border-white/15 text-[12px] rounded-[2px]">
                  <div className="flex items-center gap-2 text-[#FFFFFF]">
                    <span className="font-mono-tabular text-[11px] font-semibold text-[#2CE3F6]">
                      0{activeHighlight + 1} //
                    </span>
                    <span className="text-[#E2E8F0]">{t.hero.highlights[activeHighlight].desc}</span>
                  </div>

                  <div className="flex items-center gap-3 text-[12px] shrink-0">
                    <button
                      type="button"
                      onClick={() => setAssistantOpen(true)}
                      className="inline-flex items-center gap-1 text-[#2CE3F6] font-medium hover:text-[#FFFFFF] cursor-pointer"
                    >
                      <Bot className="w-3.5 h-3.5" strokeWidth={1.5} />
                      AI-подбор
                    </button>
                    <a
                      href={botUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#CBD5E1] hover:text-[#FFFFFF]"
                    >
                      <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Mini App
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Scroll-Velocity Reactive Infinite Obsidian Ticker */}
      <div className="bg-[#0B0E14] text-[#FFFFFF] border-b border-[#232D3D] overflow-hidden py-3 select-none">
        <div ref={marqueeRef} className="flex w-max whitespace-nowrap will-change-transform">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center">
              {marqueeItems.map((txt, i) => (
                <div key={`${dup}-${i}`} className="inline-flex items-center">
                  <span className="font-mono-tabular text-[11px] tracking-[0.14em] uppercase px-5 text-[#E2E8F0]">
                    {txt}
                  </span>
                  <span className="w-1.5 h-1.5 bg-[#2CE3F6] inline-block" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 01 / 04: Interactive Spotlight Atelier + Compact System Rail (Zero Card Wall!) */}
      <section
        id="systems"
        className="relative border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] overflow-hidden"
      >
        {/* Scrubbed Giant Architectural Ghost Wordmark */}
        <div
          aria-hidden="true"
          className="systems-ghost-word pointer-events-none select-none absolute -top-2 left-0 whitespace-nowrap font-mono-tabular font-bold tracking-[0.08em] text-[88px] lg:text-[148px] leading-none text-[var(--text-primary)] opacity-[0.03]"
        >
          COMBO.UZ // ATELIER
        </div>

        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-12 lg:py-16 relative z-10">
          {/* Header + Filter Chips */}
          <div className="reveal-block flex flex-wrap items-end justify-between gap-4 pb-6">
            <div>
              <div className="font-mono-tabular text-[12px] text-[var(--accent-brand)] tracking-[0.06em]">
                {t.catalog.sectionIndex}
              </div>
              <h2 className="text-[30px] sm:text-[36px] font-semibold tracking-[-0.025em] mt-1">
                {t.catalog.title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', ru: 'Все', uz: 'Barchasi' },
                  { id: 'zebra', ru: 'День-Ночь', uz: 'Kun-Tun' },
                  { id: 'roller', ru: 'Рулонные', uz: 'Rolikli' },
                  { id: 'special', ru: 'Плиссе и др.', uz: 'Plisse' },
                ] as const
              ).map((f) => {
                const active = catalogFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCatalogFilter(f.id)}
                    className={`btn-tactile px-3.5 h-8 text-[12px] font-medium border rounded-[2px] cursor-pointer ${
                      active
                        ? 'bg-[#0B0E14] text-[#2CE3F6] border-[#2CE3F6]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {lang === 'uz' ? f.uz : f.ru}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="draw-rule-x h-[1px] bg-[var(--border-hairline)] mb-8" />

          {/* Split Stage: Spotlight Left (7 cols) + Ultra-Clean Index Selector Right (5 cols) */}
          {activeSystem && (
            <div className="reveal-block grid grid-cols-1 lg:grid-cols-12 border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
              {/* Left 7 cols: Active System Spotlight */}
              <div className="lg:col-span-7 flex flex-col justify-between lg:border-r border-b lg:border-b-0 border-[var(--border-hairline)]">
                {/* Spotlight Header Bar */}
                <div className="px-5 py-3.5 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-tabular text-[12px] font-semibold px-2 py-0.5 bg-[#0B0E14] text-[#2CE3F6]">
                      SYS // {activeSystem.index}
                    </span>
                    <span className="text-[12px] text-[var(--text-secondary)] hidden sm:inline">
                      {t.catalog.subtitle}
                    </span>
                  </div>
                  <span className="font-mono-tabular text-[14px] font-semibold text-[var(--text-primary)]">
                    {activeSystem.priceLabel
                      ? activeSystem.priceLabel[lang]
                      : `${t.catalog.fromPrefix}${formatUzs(activeSystem.pricePerSqmUzs).replace(' UZS', '')} ${t.catalog.priceSuffix}`}
                  </span>
                </div>

                {/* Image Viewport with Kinetic Shutter Wipe */}
                <div className="relative h-[260px] sm:h-[340px] overflow-hidden bg-[#0B0E14]">
                  <img
                    ref={spotlightPhotoRef}
                    src={activeSystem.image}
                    alt={activeSystem.title[lang]}
                    className="w-full h-full object-cover will-change-transform"
                  />
                  <div
                    ref={spotlightWipeRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[#0B0E14] scale-x-0"
                  />
                </div>

                {/* Focused Spotlight Info (Zero Clutter) */}
                <div className="p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1 max-w-[460px]">
                      <h3 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em]">
                        {activeSystem.title[lang]}
                      </h3>
                      <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed">
                        {activeSystem.subtitle[lang]}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 font-mono-tabular text-[12px]">
                      <div className="px-3 py-2 border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                        <div className="text-[10px] text-[var(--text-secondary)] uppercase">
                          {t.catalog.lightLabel}
                        </div>
                        <div className="font-semibold text-[var(--text-primary)] mt-0.5">
                          {activeSystem.lightTransmission}
                        </div>
                      </div>
                      <div className="px-3 py-2 border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                        <div className="text-[10px] text-[var(--text-secondary)] uppercase">
                          {t.catalog.widthLabel}
                        </div>
                        <div className="font-semibold text-[var(--text-primary)] mt-0.5">
                          {activeSystem.widthRange}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Collapsible Specs Drawer inside Spotlight */}
                  {showSpotlightSpecs && (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3.5 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[13px] text-[var(--text-secondary)]">
                      {activeSystem.specs[lang].map((sp) => (
                        <li key={sp} className="flex items-start gap-2">
                          <span className="font-mono-tabular text-[var(--accent-brand)]">—</span>
                          <span>{sp}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleChooseSystem(activeSystem.id)}
                      className={`btn-tactile h-11 px-5 text-[13px] font-medium rounded-[2px] inline-flex items-center gap-2 cursor-pointer ${
                        productInterest === activeSystem.id
                          ? 'bg-[#0B0E14] text-[#2CE3F6] border border-[#2CE3F6]'
                          : 'bg-[var(--accent-brand)] text-[#FFFFFF] hover:bg-[var(--bg-invert)] hover:text-[var(--text-invert)]'
                      }`}
                    >
                      {productInterest === activeSystem.id ? (
                        <>
                          <Check className="w-4 h-4" strokeWidth={1.8} />
                          {t.catalog.selectedBtn}
                        </>
                      ) : (
                        <>
                          {t.catalog.selectBtn}
                          <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCalcSystemId(activeSystem.id);
                        scrollToSection('calculator');
                      }}
                      className="btn-tactile h-11 px-4 border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-primary)] text-[13px] font-medium rounded-[2px] hover:bg-[var(--bg-invert)] hover:text-[var(--text-invert)] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Calculator className="w-3.5 h-3.5" strokeWidth={1.5} />
                      {lang === 'uz' ? 'Hisoblash' : 'Рассчитать'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowSpotlightSpecs((v) => !v)}
                      className="ml-auto inline-flex items-center gap-1 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <span>{lang === 'uz' ? 'Xususiyatlar' : 'Детали'}</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          showSpotlightSpecs ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Right 5 cols: Compact Index Selector List (One Line Per System!) */}
              <div className="lg:col-span-5 flex flex-col justify-between bg-[var(--bg-canvas)]">
                <div className="divide-y divide-[var(--border-hairline)] max-h-[540px] overflow-y-auto">
                  {filteredSystems.map((sys) => {
                    const isFocused = sys.id === activeSystem.id;
                    const priceText = sys.priceLabel
                      ? sys.priceLabel[lang]
                      : `${t.catalog.fromPrefix}${formatUzs(sys.pricePerSqmUzs)}`;
                    return (
                      <button
                        key={sys.id}
                        type="button"
                        onClick={() => setActiveSystemId(sys.id)}
                        className={`w-full text-left px-4 py-3 flex items-center gap-3.5 transition-all cursor-pointer border-l-[3px] ${
                          isFocused
                            ? 'bg-[#0B0E14] text-[#FFFFFF] border-l-[#2CE3F6]'
                            : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-l-transparent hover:bg-[var(--bg-subtle)] hover:pl-5'
                        }`}
                      >
                        <img
                          src={sys.image}
                          alt={sys.title[lang]}
                          className="w-12 h-10 object-cover border border-[var(--border-hairline)] shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-mono-tabular text-[11px] font-semibold ${
                                isFocused ? 'text-[#2CE3F6]' : 'text-[var(--accent-brand)]'
                              }`}
                            >
                              {sys.index}
                            </span>
                            <span className="text-[14px] font-semibold truncate">
                              {sys.title[lang]}
                            </span>
                          </div>
                          <div
                            className={`font-mono-tabular text-[11px] mt-0.5 ${
                              isFocused ? 'text-[#94A3B8]' : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            {priceText}
                          </div>
                        </div>
                        <ArrowRight
                          className={`w-4 h-4 shrink-0 transition-transform ${
                            isFocused ? 'text-[#2CE3F6] translate-x-0.5' : 'text-[var(--text-secondary)]'
                          }`}
                          strokeWidth={1.5}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Compact Bottom Action: Consultation or AI Picker */}
                <div className="p-4 bg-[#0B0E14] text-[#FFFFFF] border-t border-[#232D3D] flex flex-wrap items-center justify-between gap-2.5">
                  <div className="text-[12px] text-[#94A3B8]">
                    {lang === 'uz' ? 'Tanlashda qiynalayapsizmi?' : 'Сложно выбрать?'}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleChooseSystem('consultation')}
                      className="btn-tactile px-3 h-8 border border-[#232D3D] text-[12px] text-[#FFFFFF] hover:border-[#2CE3F6] rounded-[2px] cursor-pointer"
                    >
                      {lang === 'uz' ? 'Joyida tanlash' : 'С мастером'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssistantOpen(true)}
                      className="btn-tactile px-3 h-8 bg-[#14A9CE] text-[#0B0E14] text-[12px] font-semibold rounded-[2px] hover:bg-[#2CE3F6] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Bot className="w-3.5 h-3.5" strokeWidth={1.6} />
                      AI-подбор
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 02 / 04: Live Parametric Calculator + Animated CAD Window Quote */}
      <section
        id="calculator"
        className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
          <div className="reveal-block flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
            <div>
              <div className="font-mono-tabular text-[12px] text-[var(--accent-brand)] tracking-[0.06em]">
                02 / 04
              </div>
              <h2 className="text-[30px] sm:text-[36px] font-semibold tracking-[-0.025em] mt-1">
                {lang === 'uz' ? 'Onlayn kalkulyator' : 'Онлайн-калькулятор'}
              </h2>
            </div>
            <p className="text-[14px] text-[var(--text-secondary)]">
              {lang === 'uz'
                ? 'Minimal hisob 1,0 m² · Aniq narx o‘lchovda belgilanadi'
                : 'Минимальный расчёт 1,0 м² · Точная смета на замере'}
            </p>
          </div>

          <div className="reveal-block grid grid-cols-1 lg:grid-cols-12 border border-[var(--border-strong)] bg-[var(--bg-canvas)]">
            {/* Left 7 cols: Tactile Controls */}
            <div className="lg:col-span-7 p-6 space-y-5">
              <div>
                <label className="block text-[12px] text-[var(--text-secondary)] mb-1.5">
                  {lang === 'uz' ? 'Tizim turi' : 'Система'}
                </label>
                <select
                  value={calcSystemId}
                  onChange={(e) => setCalcSystemId(e.target.value)}
                  className="w-full h-11 px-3 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] text-[14px] font-medium focus:outline-none focus:border-[var(--border-strong)]"
                >
                  {initialCatalogSystems.map((sys) => (
                    <option key={sys.id} value={sys.id}>
                      {sys.index} · {sys.title[lang]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-[var(--text-secondary)]">
                      {lang === 'uz' ? 'Kenglik' : 'Ширина'}
                    </span>
                    <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                      {parsedW} см
                    </span>
                  </div>
                  <input
                    type="range"
                    min={35}
                    max={400}
                    value={parsedW}
                    onChange={(e) => setCalcWidthCm(Number(e.target.value))}
                    className="combo-range w-full bg-[var(--border-hairline)]"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-[var(--text-secondary)]">
                      {lang === 'uz' ? 'Balandlik' : 'Высота'}
                    </span>
                    <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                      {parsedH} см
                    </span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={400}
                    value={parsedH}
                    onChange={(e) => setCalcHeightCm(Number(e.target.value))}
                    className="combo-range w-full bg-[var(--border-hairline)]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[var(--border-hairline)]">
                <div className="flex items-center gap-3">
                  <span className="text-[12px] text-[var(--text-secondary)]">
                    {lang === 'uz' ? 'Derazalar soni:' : 'Количество окон:'}
                  </span>
                  <div className="inline-flex items-center border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                    <button
                      type="button"
                      onClick={() => setCalcQty((q) => Math.max(1, q - 1))}
                      className="w-9 h-9 flex items-center justify-center hover:bg-[var(--bg-subtle)] cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center font-mono-tabular text-[13px] font-semibold">
                      {parsedQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCalcQty((q) => Math.min(30, q + 1))}
                      className="w-9 h-9 flex items-center justify-center hover:bg-[var(--bg-subtle)] cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="font-mono-tabular text-[13px] text-[var(--text-secondary)]">
                  {lang === 'uz' ? 'Maydon:' : 'Площадь:'}{' '}
                  <strong className="text-[var(--text-primary)]">{totalAreaSqm} м²</strong>
                </div>
              </div>
            </div>

            {/* Right 5 cols: Obsidian Parametric CAD Preview + Rolling GSAP Counter */}
            <div className="lg:col-span-5 bg-[#0B0E14] text-[#FFFFFF] blueprint-grid-dark p-6 flex flex-col justify-between gap-5 lg:border-l border-t lg:border-t-0 border-[#232D3D]">
              <div className="flex items-center justify-between font-mono-tabular text-[11px] text-[#2CE3F6]">
                <span>CAD // {parsedW}×{parsedH} CM</span>
                <span>{parsedQty} PCS</span>
              </div>

              {/* Dynamic Proportional Window SVG */}
              <div className="flex items-center justify-center py-1">
                <svg viewBox="0 0 200 160" className="w-full max-w-[240px] h-[145px]">
                  <rect
                    x={cadX}
                    y={cadY}
                    width={cadFrameW}
                    height={cadFrameH}
                    fill="#11161F"
                    stroke="#2CE3F6"
                    strokeWidth="1.4"
                  />
                  <rect
                    x={cadX}
                    y={cadY}
                    width={cadFrameW}
                    height={7}
                    fill="#2CE3F6"
                  />
                  {Array.from({ length: cadSlats }).map((_, i) => {
                    const y = cadY + 12 + i * 11;
                    if (y >= cadY + cadFrameH - 4) return null;
                    return (
                      <line
                        key={i}
                        x1={cadX + 3}
                        y1={y}
                        x2={cadX + cadFrameW - 3}
                        y2={y}
                        stroke={i % 2 === 0 ? '#14A9CE' : '#232D3D'}
                        strokeWidth="3"
                      />
                    );
                  })}
                  <text
                    x="100"
                    y={Math.min(156, cadY + cadFrameH + 14)}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#94A3B8"
                    fontFamily="monospace"
                  >
                    {parsedW} cm
                  </text>
                </svg>
              </div>

              <div className="space-y-3 pt-3 border-t border-[#232D3D]">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[12px] text-[#94A3B8]">
                    {lang === 'uz' ? 'Taxminiy narx:' : 'Ориентир:'}
                  </span>
                  <div className="font-mono-tabular text-[22px] font-semibold text-[#2CE3F6]">
                    {estimatedTotalUzs > 0 ? (
                      <>
                        {lang === 'uz' ? '' : 'от '}
                        <span ref={calcCounterRef}>{formatUzs(estimatedTotalUzs)}</span>
                        {lang === 'uz' ? ' dan' : ''}
                      </>
                    ) : (
                      selectedCalcSys?.priceLabel?.[lang] || '—'
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleApplyCalcToBooking}
                  className="btn-tactile w-full h-11 bg-[#14A9CE] text-[#0B0E14] text-[13px] font-semibold rounded-[2px] hover:bg-[#2CE3F6] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{lang === 'uz' ? 'Hisob bilan yozilish' : 'Заказать с этим расчётом'}</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
                </button>
              </div>
            </div>
          </div>

          {/* Moved Optical Light Simulator & Key Production Specs */}
          <div className="reveal-block grid grid-cols-1 lg:grid-cols-12 border border-[var(--border-hairline)] bg-[#0B0E14] text-[#FFFFFF]">
            <div className="lg:col-span-8">
              <HeroLightSimulator lang={lang} compact />
            </div>
            <div className="lg:col-span-4 flex flex-col justify-between p-6 border-t lg:border-t-0 lg:border-l border-[#232D3D] bg-[#0B0E14]">
              <div className="space-y-2">
                <div className="font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[#2CE3F6]">
                  OPTIC // STUDIO STAND
                </div>
                <h3 className="text-[18px] font-semibold text-[#FFFFFF]">
                  {lang === 'uz'
                    ? 'Kun-Tun yorug‘lik simulyatori'
                    : 'Симулятор света День-Ночь'}
                </h3>
                <p className="text-[13px] text-[#94A3B8]">
                  {lang === 'uz'
                    ? 'Slayderni surib mato chiziqlarining yorug‘likni qanday to‘sishini tekshiring.'
                    : 'Двигайте ползунок, чтобы проверить регулировку освещения от мягкого рассеивания до затемнения.'}
                </p>
              </div>

              <div className="grid grid-cols-3 border border-[#232D3D] bg-[#11161F] mt-5">
                <div className="p-3 border-r border-[#232D3D]">
                  <div className="text-[10px] uppercase tracking-[0.05em] text-[#94A3B8]">
                    {t.hero.specWidthLabel}
                  </div>
                  <div className="font-mono-tabular text-[12px] font-semibold mt-0.5 text-[#2CE3F6]">
                    {t.hero.specWidthVal}
                  </div>
                </div>
                <div className="p-3 border-r border-[#232D3D]">
                  <div className="text-[10px] uppercase tracking-[0.05em] text-[#94A3B8]">
                    {t.hero.specFabricLabel}
                  </div>
                  <div className="font-mono-tabular text-[12px] font-semibold mt-0.5">
                    {t.hero.specFabricVal}
                  </div>
                </div>
                <div className="p-3">
                  <div className="text-[10px] uppercase tracking-[0.05em] text-[#94A3B8]">
                    {t.hero.specWarrantyLabel}
                  </div>
                  <div className="font-mono-tabular text-[12px] font-semibold mt-0.5">
                    {t.hero.specWarrantyVal}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <PriceListPanel lang={lang} />
        </div>
      </section>

      {/* SECTION 03 / 04: Reversed Split Mounting Blueprint Theatre */}
      <section
        id="mounting"
        className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="reveal-block flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
            <div>
              <div className="font-mono-tabular text-[12px] text-[var(--accent-brand)] tracking-[0.06em]">
                {t.mounting.sectionIndex}
              </div>
              <h2 className="text-[30px] sm:text-[36px] font-semibold tracking-[-0.025em] mt-1">
                {t.mounting.title}
              </h2>
            </div>
            <p className="text-[14px] text-[var(--text-secondary)] max-w-[380px]">
              {t.mounting.subtitle}
            </p>
          </div>

          <div className="reveal-block grid grid-cols-1 lg:grid-cols-12 border border-t-0 border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {/* Left 8 cols: Oversized Dark Architectural CAD Stage with Laser Scanline */}
            <div
              ref={mountStageRef}
              className="relative overflow-hidden lg:col-span-8 p-6 lg:p-8 flex flex-col justify-between gap-5 bg-[#0B0E14] text-[#FFFFFF] blueprint-grid-dark lg:border-r border-b lg:border-b-0 border-[#232D3D]"
            >
              {/* Animated Laser Scan Sweep */}
              <div
                aria-hidden="true"
                className="mount-laser-scan pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#2CE3F6] shadow-[0_0_16px_2px_rgba(44,227,246,0.65)] opacity-0"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono-tabular text-[11px] uppercase tracking-[0.08em] text-[#2CE3F6]">
                  BLUEPRINT // {currentMountItem.index}
                </div>
                <span className="font-mono-tabular text-[12px] px-3 py-1 bg-[#11161F] border border-[#2CE3F6] text-[#2CE3F6] rounded-[2px]">
                  {t.mounting.toleranceLabel}: {currentMountItem.tolerance}
                </span>
              </div>

              <MountSchematicSvg type={activeMount} large />

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#232D3D]">
                <span className="text-[14px] text-[#E2E8F0]">{currentMountItem.pros}</span>
                <a
                  href="#booking"
                  className="btn-tactile h-9 px-4 bg-[#14A9CE] text-[#0B0E14] text-[12px] font-semibold rounded-[2px] hover:bg-[#2CE3F6] inline-flex items-center gap-1.5"
                >
                  {lang === 'uz' ? 'O‘lchovda aniqlash' : 'Выбрать замер'}
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.8} />
                </a>
              </div>
            </div>

            {/* Right 4 cols: Minimal 4 Selector Tabs (Zero Duplicate Text!) */}
            <div className="lg:col-span-4 divide-y divide-[var(--border-hairline)] flex flex-col">
              {t.mounting.items.map((item) => {
                const isSelected = activeMount === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveMount(item.id)}
                    className={`flex-1 w-full text-left p-5 transition-colors cursor-pointer flex items-center justify-between gap-3 border-l-[3px] ${
                      isSelected
                        ? 'bg-[var(--bg-canvas)] text-[var(--text-primary)] border-l-[var(--accent-brand)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-l-transparent hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular text-[11px] font-semibold text-[var(--accent-brand)]">
                          {item.index}
                        </span>
                        <span className="font-mono-tabular text-[11px] px-1.5 py-0.5 border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                          {item.tolerance}
                        </span>
                      </div>
                      <div className="text-[16px] font-semibold text-[var(--text-primary)] mt-1">
                        {item.title}
                      </div>
                    </div>
                    <ArrowRight
                      className={`w-4 h-4 shrink-0 transition-transform ${
                        isSelected ? 'text-[var(--accent-brand)] translate-x-0.5' : 'opacity-40'
                      }`}
                      strokeWidth={1.5}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 04 / 04: Streamlined Online Booking Atelier */}
      <section
        id="booking"
        className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="reveal-block flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
            <div>
              <div className="font-mono-tabular text-[12px] text-[var(--accent-brand)] tracking-[0.06em]">
                {t.booking.sectionIndex}
              </div>
              <h2 className="text-[30px] sm:text-[36px] font-semibold tracking-[-0.025em] mt-1">
                {t.booking.title}
              </h2>
            </div>
            <p className="text-[14px] text-[var(--text-secondary)]">{t.booking.subtitle}</p>
          </div>

          <div className="reveal-block grid grid-cols-1 lg:grid-cols-12 border border-t-0 border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {/* Left 5 cols: Obsidian Date & Live Slots */}
            <div className="lg:col-span-5 p-6 bg-[#0B0E14] text-[#FFFFFF] space-y-6 lg:border-r border-b lg:border-b-0 border-[#232D3D]">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[#FFFFFF]">
                    {t.booking.stepDateLabel}
                  </div>
                  <button
                    type="button"
                    onClick={() => setAssistantOpen(true)}
                    className="text-[12px] font-medium text-[#2CE3F6] hover:text-[#FFFFFF] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5" strokeWidth={1.5} />
                    AI
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {days.slice(0, 12).map((d) => {
                    const isSelected = selectedDate === d.date;
                    return (
                      <button
                        key={d.date}
                        type="button"
                        onClick={() => handleSelectDate(d.date)}
                        className={`btn-tactile p-2.5 text-left border rounded-[2px] cursor-pointer ${
                          isSelected
                            ? 'bg-[#14A9CE] text-[#0B0E14] border-[#2CE3F6]'
                            : 'bg-[#11161F] text-[#FFFFFF] border-[#232D3D] hover:border-[#2CE3F6]'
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
                          {t.booking.slotFree}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[#FFFFFF] mb-3">
                  {t.booking.stepSlotLabel}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(currentDayData?.slots || []).map((slot) => {
                    const isSelected = selectedSlot === slot.timeSlot;
                    return (
                      <button
                        key={slot.timeSlot}
                        type="button"
                        onClick={() => {
                          setSelectedSlot(slot.timeSlot);
                          setCreatedBooking(null);
                        }}
                        className={`btn-tactile h-11 px-3 border rounded-[2px] flex items-center justify-between cursor-pointer ${
                          isSelected
                            ? 'bg-[#2CE3F6] text-[#0B0E14] border-[#2CE3F6]'
                            : 'bg-[#11161F] text-[#FFFFFF] border-[#232D3D] hover:border-[#2CE3F6]'
                        }`}
                      >
                        <span className="font-mono-tabular text-[13px] font-medium">
                          {slot.timeSlot.replace('-', '–')}
                        </span>
                        <span className="font-mono-tabular text-[11px]">{t.booking.slotFree}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 bg-[#11161F] border border-[#232D3D] flex items-center justify-between gap-3">
                <div>
                  <div className="text-[13px] font-semibold text-[#FFFFFF]">
                    {t.booking.botFastTrackTitle}
                  </div>
                  <p className="text-[11px] text-[#94A3B8] mt-0.5">{t.booking.botFastTrackDesc}</p>
                </div>
                <a
                  href={botUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-tactile shrink-0 h-9 px-3 border border-[#2CE3F6] text-[#2CE3F6] text-[12px] font-medium rounded-[2px] hover:bg-[#2CE3F6] hover:text-[#0B0E14] inline-flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Mini App
                </a>
              </div>
            </div>

            {/* Right 7 cols: Concise Form / Success */}
            <div className="lg:col-span-7 p-6 lg:p-8 bg-[var(--bg-surface)]">
              {createdBooking ? (
                <div className="h-full flex flex-col justify-between space-y-6">
                  <div className="p-5 border border-[var(--status-success)] bg-[var(--bg-canvas)] space-y-2.5">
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
                    <p className="text-[14px] text-[var(--text-secondary)]">{t.booking.successBody}</p>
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
                    <div className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-primary)]">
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                  </div>

                  <div className="p-3.5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-[2px] flex items-start gap-2.5 text-[12px] leading-relaxed">
                    <Info
                      className="w-4 h-4 text-[var(--accent-brand)] shrink-0 mt-0.5"
                      strokeWidth={1.5}
                    />
                    <div className="space-y-0.5">
                      <div className="text-[var(--status-success)] font-semibold">
                        {t.booking.visitFeeFree}
                      </div>
                      <div className="text-[var(--text-secondary)]">{t.booking.visitFeePaid}</div>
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

      {/* UNIFIED ARCHITECTURAL FOOTER + CONTACTS (Zero Duplicate Contact Cards!) */}
      <footer id="contacts" className="bg-[var(--bg-rail)] text-[#FFFFFF] pb-20">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-10 lg:py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-[#232D3D]">
            <div>
              <img
                src="/images/logo-dark.png"
                alt="COMBO.UZ"
                className="h-10 w-auto object-contain"
              />
              <p className="text-[13px] text-[#94A3B8] mt-3">{t.footer.copyright}</p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.06em] text-[#94A3B8]">
                <MapPin className="w-3.5 h-3.5 text-[#2CE3F6]" strokeWidth={1.5} />
                {t.footer.addressLabel}
              </div>
              <div className="text-[14px] text-[#FFFFFF]">
                {lang === 'uz' ? storeInfo.addressUz : storeInfo.addressRu}
              </div>
              <a
                href={storeInfo.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[12px] text-[#2CE3F6] hover:underline pt-0.5"
              >
                {lang === 'uz' ? 'Xaritada ochish' : 'На карте'}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.06em] text-[#94A3B8]">
                <Clock className="w-3.5 h-3.5 text-[#2CE3F6]" strokeWidth={1.5} />
                {t.footer.hoursLabel}
              </div>
              <div className="font-mono-tabular text-[14px] text-[#FFFFFF]">
                {lang === 'uz' ? storeInfo.hoursUz : storeInfo.hoursRu}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.06em] text-[#94A3B8]">
                <Phone className="w-3.5 h-3.5 text-[#2CE3F6]" strokeWidth={1.5} />
                {t.footer.phoneLabel}
              </div>
              <a
                href={`tel:${storeInfo.phone.replace(/\s+/g, '')}`}
                className="block font-mono-tabular text-[16px] font-semibold text-[#FFFFFF] hover:text-[#2CE3F6]"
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
                className="inline-flex items-center gap-1.5 text-[12px] text-[#2CE3F6] hover:underline"
              >
                <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                @{botUsername} · Mini App
              </a>
            </div>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-between text-[12px] text-[#8E929B]">
            <span>© {new Date().getFullYear()} COMBO.UZ</span>
            <span className="font-mono-tabular">TASHKENT · UTC+5</span>
          </div>
        </div>
      </footer>

      {/* Floating Magnetic Section Orientation Compass */}
      <nav
        aria-label="Quick section orientation"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 bg-[#0B0E14]/92 backdrop-blur-md border border-[#232D3D] px-2 py-1.5 flex items-center gap-1 shadow-xl max-w-[95vw] overflow-x-auto"
      >
        {compassItems.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className={`px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap rounded-[2px] transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                active
                  ? 'bg-[#14A9CE] text-[#0B0E14] font-semibold'
                  : 'text-[#94A3B8] hover:text-[#FFFFFF]'
              }`}
            >
              <span className="font-mono-tabular text-[10px] opacity-80">{item.index}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <BookingAssistant
        lang={lang}
        open={assistantOpen}
        onOpenChange={setAssistantOpen}
        onBookingCreated={() => refreshSlots(selectedDate)}
      />
    </div>
  );
}
