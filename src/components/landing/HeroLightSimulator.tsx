'use client';

import gsap from 'gsap';
import { Moon, SlidersHorizontal, Sun } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ClientLanguage } from '@/db/schema';

export function HeroLightSimulator({ lang }: { lang: ClientLanguage }) {
  const [openPercent, setOpenPercent] = useState<number>(62);
  const frameRef = useRef<HTMLDivElement>(null);
  const photoWrapRef = useRef<HTMLDivElement>(null);
  const beamRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const photoWrap = photoWrapRef.current;
    const beam = beamRef.current;
    if (!frame || !photoWrap || !beam) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const rotXTo = gsap.quickTo(photoWrap, 'rotationX', { duration: 0.55, ease: 'power3.out' });
    const rotYTo = gsap.quickTo(photoWrap, 'rotationY', { duration: 0.55, ease: 'power3.out' });
    const shiftXTo = gsap.quickTo(photoWrap, 'x', { duration: 0.65, ease: 'power3.out' });
    const shiftYTo = gsap.quickTo(photoWrap, 'y', { duration: 0.65, ease: 'power3.out' });
    const beamXTo = gsap.quickTo(beam, 'xPercent', { duration: 0.7, ease: 'power2.out' });

    const onMove = (e: PointerEvent) => {
      const rect = frame.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      rotYTo(nx * 5.5);
      rotXTo(-ny * 4.5);
      shiftXTo(nx * -14);
      shiftYTo(ny * -10);
      beamXTo(nx * 45);
    };

    const onLeave = () => {
      rotXTo(0);
      rotYTo(0);
      shiftXTo(0);
      shiftYTo(0);
      beamXTo(0);
    };

    frame.addEventListener('pointermove', onMove);
    frame.addEventListener('pointerleave', onLeave);
    return () => {
      frame.removeEventListener('pointermove', onMove);
      frame.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const slatDarkness = Math.max(0.06, Math.min(0.88, (100 - openPercent) * 0.0086));
  const slatShiftPx = Math.round(((100 - openPercent) / 100) * 15);
  const ambientDim = Math.max(0, (100 - openPercent) * 0.0046);
  const sunGlowOpacity = Math.max(0, (openPercent - 20) / 100) * 0.34;

  const presets = [
    { val: 10, labelRu: 'Ночь', labelUz: 'Tun' },
    { val: 58, labelRu: 'Комбо', labelUz: 'Kombo' },
    { val: 95, labelRu: 'День', labelUz: 'Kun' },
  ];

  return (
    <div
      ref={frameRef}
      style={{ perspective: '1000px' }}
      className="relative flex-1 min-h-[370px] lg:min-h-[540px] overflow-hidden bg-[#0B0E14] select-none"
    >
      {/* 3D Depth Photo Layer */}
      <div
        ref={photoWrapRef}
        className="w-full h-full will-change-transform"
        style={{ transformStyle: 'preserve-3d' }}
      >
        <img
          src="/images/hero-combo.jpg"
          alt="COMBO.UZ Day-Night architectural blinds"
          className="hero-photo-parallax w-full h-full object-cover scale-105 transition-[filter] duration-200"
          style={{
            filter: `brightness(${(1 - ambientDim).toFixed(2)}) contrast(1.03)`,
          }}
        />
      </div>

      {/* Kinetic Sunlight Optical Beam */}
      <div
        ref={beamRef}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-y-10 left-1/4 w-1/2 -skew-x-12 will-change-transform transition-opacity duration-300"
        style={{
          opacity: sunGlowOpacity,
          background:
            'linear-gradient(90deg, transparent 0%, rgba(44, 227, 246, 0.16) 45%, rgba(255, 255, 255, 0.24) 55%, transparent 100%)',
        }}
      />

      {/* Interactive Day-Night Zebra Slat Optical Simulation */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{
          opacity: openPercent >= 96 ? 0 : 1,
          backgroundImage: `repeating-linear-gradient(
            to bottom,
            rgba(11, 14, 20, ${slatDarkness.toFixed(2)}) 0px,
            rgba(11, 14, 20, ${slatDarkness.toFixed(2)}) 14px,
            transparent 14px,
            transparent ${14 + slatShiftPx}px
          )`,
        }}
      />

      {/* Kinetic 10-Slat Architectural Aperture Shutter Reveal Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 grid grid-rows-10"
      >
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className="hero-shutter-slat w-full h-full bg-[#0B0E14] border-b border-[#18202C] origin-top scale-y-0"
          />
        ))}
      </div>

      {/* Top Architectural Coordinate & Live Openness Badge */}
      <div className="hero-coord-tag absolute top-3.5 left-3.5 right-3.5 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <div className="px-2.5 py-1 bg-[#0B0E14]/88 backdrop-blur-sm border border-[#232D3D] font-mono-tabular text-[10px] tracking-[0.09em] text-[#2CE3F6] uppercase">
          41.31°N · 69.27°E // OPTIC
        </div>
        <div className="px-2.5 py-1 bg-[#0B0E14]/88 backdrop-blur-sm border border-[#232D3D] font-mono-tabular text-[10px] tracking-[0.06em] text-[#FFFFFF]">
          LUX {Math.round(openPercent * 8.4)} lx
        </div>
      </div>

      {/* Compact Vertical Aperture Level Gauge on Right Edge */}
      <div
        aria-hidden="true"
        className="hidden sm:flex flex-col items-center gap-1 absolute right-3.5 top-1/2 -translate-y-1/2 z-20 py-2 px-1 bg-[#0B0E14]/80 border border-[#232D3D] pointer-events-none"
      >
        <div className="w-1 h-24 bg-[#232D3D] relative overflow-hidden">
          <div
            className="absolute bottom-0 inset-x-0 bg-[#2CE3F6] transition-[height] duration-150"
            style={{ height: `${openPercent}%` }}
          />
        </div>
        <span className="font-mono-tabular text-[9px] text-[#94A3B8]">{openPercent}%</span>
      </div>

      {/* Optical Control Dock */}
      <div className="hero-sim-dock absolute inset-x-3 bottom-3 z-20 bg-[#0B0E14]/92 backdrop-blur-md border border-[#232D3D] text-[#FFFFFF] px-3.5 py-2.5 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <div className="inline-flex items-center gap-1.5 font-mono-tabular tracking-[0.05em] uppercase text-[#2CE3F6]">
            <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{lang === 'uz' ? 'KUN-TUN NAZORATI' : 'КОНТРОЛЬ СВЕТА'}</span>
          </div>
          <span className="font-mono-tabular font-semibold text-[#FFFFFF]">{openPercent}%</span>
        </div>

        <div className="flex items-center gap-2.5">
          <Moon className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" strokeWidth={1.5} />
          <input
            type="range"
            min={0}
            max={100}
            value={openPercent}
            aria-label={
              lang === 'uz'
                ? 'Yorug‘lik o‘tkazuvchanligini sozlash'
                : 'Регулировка светопропускания'
            }
            onChange={(e) => setOpenPercent(Number(e.target.value))}
            className="combo-range flex-1 bg-[#232D3D]"
          />
          <Sun className="w-3.5 h-3.5 text-[#2CE3F6] shrink-0" strokeWidth={1.5} />

          <div className="flex items-center gap-1 ml-1">
            {presets.map((p) => {
              const active = Math.abs(openPercent - p.val) <= 8;
              return (
                <button
                  key={p.val}
                  type="button"
                  onClick={() => setOpenPercent(p.val)}
                  className={`px-2 py-0.5 text-[10px] font-mono-tabular uppercase rounded-[2px] border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#14A9CE] text-[#0B0E14] border-[#2CE3F6] font-semibold'
                      : 'bg-transparent text-[#C8C6BE] border-[#232D3D] hover:text-[#FFFFFF]'
                  }`}
                >
                  {lang === 'uz' ? p.labelUz : p.labelRu}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
