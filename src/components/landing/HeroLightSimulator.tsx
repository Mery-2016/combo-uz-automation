'use client';

import { Moon, SlidersHorizontal, Sun } from 'lucide-react';
import { useState } from 'react';
import type { ClientLanguage } from '@/db/schema';

export function HeroLightSimulator({ lang }: { lang: ClientLanguage }) {
  const [openPercent, setOpenPercent] = useState<number>(60);

  // Compute physical slat opacity and zebra phase offset (pure optical light simulation)
  const slatDarkness = Math.max(0.06, Math.min(0.86, (100 - openPercent) * 0.0085));
  const slatShiftPx = Math.round(((100 - openPercent) / 100) * 14);
  const ambientDim = Math.max(0, (100 - openPercent) * 0.0044);

  const presets = [
    { val: 10, labelRu: 'Ночь', labelUz: 'Tun' },
    { val: 55, labelRu: 'Комбо', labelUz: 'Kombo' },
    { val: 95, labelRu: 'День', labelUz: 'Kun' },
  ];

  return (
    <div className="relative flex-1 min-h-[340px] lg:min-h-[480px] overflow-hidden border-b lg:border-b-0 border-[var(--border-hairline)] group">
      {/* Main architectural blind photograph with scroll parallax hook */}
      <img
        src="/images/hero-combo.jpg"
        alt="COMBO.UZ Day-Night architectural blinds"
        className="hero-photo-parallax w-full h-full object-cover transition-[filter] duration-200"
        style={{
          filter: `brightness(${(1 - ambientDim).toFixed(2)})`,
        }}
      />

      {/* Kinetic 6-slat mechanical shutter reveal overlay animated by GSAP Hero Timeline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 grid grid-rows-6"
      >
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="hero-shutter-slat w-full h-full bg-[#0B0E14] origin-top scale-y-0"
          />
        ))}
      </div>

      {/* Interactive Day-Night Zebra Slat Optical Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{
          opacity: openPercent >= 95 ? 0 : 1,
          backgroundImage: `repeating-linear-gradient(
            to bottom,
            rgba(11, 14, 20, ${slatDarkness.toFixed(2)}) 0px,
            rgba(11, 14, 20, ${slatDarkness.toFixed(2)}) 14px,
            transparent 14px,
            transparent ${14 + slatShiftPx}px
          )`,
        }}
      />

      {/* Architectural coordinate tag top-left */}
      <div className="hero-coord-tag absolute top-3.5 left-3.5 z-20 px-2.5 py-1 bg-[#0B0E14]/85 border border-[#2B2D33] font-mono-tabular text-[10px] tracking-[0.08em] text-[#2CE3F6] uppercase">
        41.31°N · 69.27°E // SYS-01
      </div>

      {/* Compact optical telemetry & interactive Day-Night control dock inside frame */}
      <div className="hero-sim-dock absolute inset-x-3 bottom-3 z-20 bg-[#0B0E14]/90 backdrop-blur-md border border-[#2B2D33] text-[#FFFFFF] px-3.5 py-2.5 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <div className="inline-flex items-center gap-1.5 font-mono-tabular tracking-[0.04em] uppercase text-[#2CE3F6]">
            <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>
              {lang === 'uz' ? 'KUN-TUN YORUG‘LIK REJIMI' : 'КОНТРОЛЬ СВЕТА ДЕНЬ-НОЧЬ'}
            </span>
          </div>
          <span className="font-mono-tabular font-semibold text-[#FFFFFF]">
            {openPercent}%
          </span>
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
            className="flex-1 h-1.5 accent-[#2CE3F6] cursor-pointer bg-[#232D3D]"
          />
          <Sun className="w-3.5 h-3.5 text-[#2CE3F6] shrink-0" strokeWidth={1.5} />

          <div className="hidden sm:flex items-center gap-1 ml-1">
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
                      : 'bg-transparent text-[#C8C6BE] border-[#2B2D33] hover:text-[#FFFFFF]'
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
