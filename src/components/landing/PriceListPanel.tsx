'use client';

import { FileSpreadsheet, Search } from 'lucide-react';
import { useState } from 'react';
import type { ClientLanguage } from '@/db/schema';
import { formatUzs } from '@/lib/constants';
import {
  PRICELIST_DATE,
  PRICELIST_PLISSE,
  PRICELIST_ROLLER,
  PRICELIST_TULLE,
} from '@/lib/pricelist';

type PriceTab = 'roller' | 'tulle' | 'plisse';

export function PriceListPanel({ lang }: { lang: ClientLanguage }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<PriceTab>('roller');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const rollerRows = PRICELIST_ROLLER.filter(
    (r) =>
      !q ||
      r.collection.toLowerCase().includes(q) ||
      r.category.toLowerCase().includes(q)
  );
  const tulleRows = PRICELIST_TULLE.filter(
    (r) => !q || r.name.toLowerCase().includes(q) || r.section.toLowerCase().includes(q)
  );
  const plisseRows = PRICELIST_PLISSE.filter(
    (r) => !q || r.collection.toLowerCase().includes(q)
  );

  return (
    <div id="pricelist" className="mt-8 border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      <div className="px-5 py-4 bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <FileSpreadsheet className="w-4 h-4 text-[var(--accent-brand)]" strokeWidth={1.5} />
          <div>
            <div className="text-[14px] font-semibold text-[var(--text-primary)]">
              {lang === 'uz'
                ? 'Kolleksiyalar bo‘yicha to‘liq narxlar jadvali (UZS)'
                : 'Полный прайс-лист по коллекциям (UZS)'}
            </div>
            <div className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">
              {lang === 'uz'
                ? `Manba: COMBO.UZ chakana narxlari (${PRICELIST_DATE})`
                : `Розничный прайс COMBO.UZ от ${PRICELIST_DATE} · Финальный расчет уточняется на замере`}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="h-9 px-4 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] text-[13px] font-medium rounded-[2px] hover:bg-[var(--bg-invert)] hover:text-[var(--text-invert)] transition-colors cursor-pointer"
        >
          {open
            ? lang === 'uz'
              ? 'Jadvalni yopish'
              : 'Скрыть прайс-лист'
            : lang === 'uz'
              ? 'Praisni ochish (45+ kolleksiya)'
              : 'Открыть прайс-лист (45+ коллекций)'}
        </button>
      </div>

      {open && (
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex border border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => setTab('roller')}
                className={`px-3.5 h-9 text-[12px] font-medium border-r border-[var(--border-hairline)] cursor-pointer ${
                  tab === 'roller'
                    ? 'bg-[var(--bg-invert)] text-[var(--text-invert)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {lang === 'uz'
                  ? 'Kombo / Rollo / Double'
                  : 'Комбо / Ролло / Double'}
              </button>
              <button
                type="button"
                onClick={() => setTab('tulle')}
                className={`px-3.5 h-9 text-[12px] font-medium border-r border-[var(--border-hairline)] cursor-pointer ${
                  tab === 'tulle'
                    ? 'bg-[var(--bg-invert)] text-[var(--text-invert)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {lang === 'uz' ? 'Tyul jalyuzilar (DIKEY)' : 'Тюлевые жалюзи (DIKEY)'}
              </button>
              <button
                type="button"
                onClick={() => setTab('plisse')}
                className={`px-3.5 h-9 text-[12px] font-medium cursor-pointer ${
                  tab === 'plisse'
                    ? 'bg-[var(--bg-invert)] text-[var(--text-invert)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {lang === 'uz' ? 'Plisse / Honeycomb' : 'Плиссе и Honeycomb'}
              </button>
            </div>

            <div className="relative w-full sm:w-[260px]">
              <Search
                className="w-3.5 h-3.5 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2"
                strokeWidth={1.5}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  lang === 'uz' ? 'Kolleksiya bo‘yicha qidirish...' : 'Поиск по коллекции...'
                }
                className="w-full h-9 pl-8 pr-3 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] text-[12px] focus:outline-none focus:border-[var(--border-strong)]"
              />
            </div>
          </div>

          <div className="border border-[var(--border-hairline)] overflow-x-auto">
            {tab === 'roller' && (
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                    <th className="px-3.5 py-2.5">{lang === 'uz' ? 'Turi' : 'Категория'}</th>
                    <th className="px-3.5 py-2.5">
                      {lang === 'uz' ? 'Kolleksiya / artikul' : 'Коллекции / артикулы'}
                    </th>
                    <th className="px-3.5 py-2.5 text-right">
                      {lang === 'uz' ? 'Umumiy karniz' : 'Общий карниз'}
                    </th>
                    <th className="px-3.5 py-2.5 text-right">
                      {lang === 'uz' ? 'Kasseta' : 'Кассета'}
                    </th>
                    <th className="px-3.5 py-2.5 text-right">
                      {lang === 'uz' ? 'Mini' : 'Мини'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
                  {rollerRows.map((row) => (
                    <tr key={`${row.category}-${row.collection}`} className="hover:bg-[var(--bg-subtle)]/60">
                      <td className="px-3.5 py-2 font-medium text-[var(--accent-brand)] whitespace-nowrap">
                        {row.category}
                      </td>
                      <td className="px-3.5 py-2 text-[var(--text-primary)]">{row.collection}</td>
                      <td className="px-3.5 py-2 text-right font-mono-tabular whitespace-nowrap">
                        {row.standardUzs ? formatUzs(row.standardUzs) : '—'}
                      </td>
                      <td className="px-3.5 py-2 text-right font-mono-tabular whitespace-nowrap">
                        {row.cassetteUzs ? formatUzs(row.cassetteUzs) : '—'}
                      </td>
                      <td className="px-3.5 py-2 text-right font-mono-tabular whitespace-nowrap">
                        {row.miniUzs ? formatUzs(row.miniUzs) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === 'tulle' && (
              <table className="w-full text-left border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                    <th className="px-3.5 py-2.5">{lang === 'uz' ? "Bo'lim" : 'Раздел'}</th>
                    <th className="px-3.5 py-2.5">{lang === 'uz' ? 'Nomi' : 'Наименование'}</th>
                    <th className="px-3.5 py-2.5 text-right">{lang === 'uz' ? 'Narxi' : 'Цена'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
                  {tulleRows.map((row) => (
                    <tr key={`${row.section}-${row.name}`} className="hover:bg-[var(--bg-subtle)]/60">
                      <td className="px-3.5 py-2 font-medium text-[var(--accent-brand)] whitespace-nowrap">
                        {row.section}
                      </td>
                      <td className="px-3.5 py-2 text-[var(--text-primary)]">{row.name}</td>
                      <td className="px-3.5 py-2 text-right font-mono-tabular whitespace-nowrap">
                        {formatUzs(row.priceUzs)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === 'plisse' && (
              <table className="w-full text-left border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                    <th className="px-3.5 py-2.5">{lang === 'uz' ? 'Kolleksiya' : 'Коллекция'}</th>
                    <th className="px-3.5 py-2.5 text-right">
                      {lang === 'uz' ? '0,5 m² gacha' : 'До 0,5 м²'}
                    </th>
                    <th className="px-3.5 py-2.5 text-right">
                      {lang === 'uz' ? '1 m² gacha' : 'До 1 м²'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
                  {plisseRows.map((row) => (
                    <tr key={row.collection} className="hover:bg-[var(--bg-subtle)]/60">
                      <td className="px-3.5 py-2 text-[var(--text-primary)] font-medium">
                        {row.collection}
                      </td>
                      <td className="px-3.5 py-2 text-right font-mono-tabular whitespace-nowrap">
                        {formatUzs(row.upTo05SqmUzs)}
                      </td>
                      <td className="px-3.5 py-2 text-right font-mono-tabular whitespace-nowrap">
                        {formatUzs(row.upTo10SqmUzs)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
