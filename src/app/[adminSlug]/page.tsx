'use client';

import {
  AlertTriangle,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminShell, useAdminSession } from '@/components/admin/AdminShell';
import { BookingDrawer } from '@/components/admin/BookingDrawer';
import { MiniSparkline } from '@/components/admin/MiniSparkline';
import { canAccessFinance, canManageBookings } from '@/lib/rbac';
import {
  BOOKING_STATUSES,
  PRODUCT_INTERESTS,
  type BookingStatus,
  type ClientLanguage,
  type ProductInterest,
} from '@/db/schema';
import {
  DISTRICT_LABELS,
  formatDateDots,
  formatPhoneDisplay,
  formatUzs,
  getTashkentNow,
  SOURCE_LABELS,
  STATUS_LABELS,
  TASHKENT_DISTRICTS,
} from '@/lib/constants';

interface BookingRow {
  booking: {
    id: number;
    source: 'landing' | 'telegram' | 'manual';
    visitDate: string;
    timeSlot: string;
    district: string;
    address: string;
    productInterest: ProductInterest;
    specialistId: number | null;
    status: BookingStatus;
  };
  specialist: {
    id: number;
    fullName: string;
  } | null;
  client: {
    id: string;
    fullName: string;
    phone: string;
    telegramId: number | null;
    language: ClientLanguage;
  };
  accounting: {
    totalAmountUzs: number;
    prepaymentUzs: number;
  } | null;
}

interface AnalyticsSummary {
  visitsTodayCount: number;
  nearestTodaySlot: string | null;
  newBookingsCount: number;
  totalRevenueUzs: number;
  remainingBalanceUzs: number;
}

function getStatusBadgeStyle(status: BookingStatus): string {
  switch (status) {
    case 'CONFIRMED':
    case 'INSTALLED':
      return 'border-[#1F6E43] text-[#1F6E43] bg-[#FFFFFF]';
    case 'RESCHEDULED':
    case 'NEW':
      return 'border-[#B4690E] text-[#B4690E] bg-[#FFFFFF]';
    case 'CANCELED':
      return 'border-[#B42318] text-[#B42318] bg-[#FFFFFF]';
    default:
      return 'border-[#0B0E14] text-[#0B0E14] bg-[#EBF1F6]';
  }
}

function BookingsDashboardContent() {
  const { user } = useAdminSession();
  const canCreate = user ? canManageBookings(user.role) : false;
  const showFinance = user ? canAccessFinance(user.role) : false;
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<BookingRow[]>([]);
  const [specialistsList, setSpecialistsList] = useState<Array<{ id: number; fullName: string }>>([]);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // Filters
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');

  // Manual creation modal
  const [showNewModal, setShowNewModal] = useState(false);
  const [newForm, setNewForm] = useState({
    fullName: '',
    phone: '+998',
    language: 'ru' as ClientLanguage,
    district: 'Chilonzor' as (typeof TASHKENT_DISTRICTS)[number],
    address: '',
    visitDate: getTashkentNow().dateStr,
    timeSlot: '11:00-13:00',
    productInterest: 'combo' as ProductInterest,
    specialistId: '' as number | '',
    adminNote: '',
  });
  const [newError, setNewError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set('q', q.trim());
      if (statusFilter !== 'ALL') sp.set('status', statusFilter);
      if (districtFilter !== 'ALL') sp.set('district', districtFilter);
      if (dateFilter) sp.set('date', dateFilter);

      const [bookingsRes, summaryRes, specRes] = await Promise.all([
        fetch(`/api/admin/bookings?${sp.toString()}`),
        fetch('/api/admin/analytics/summary?period=month'),
        fetch('/api/admin/specialists'),
      ]);

      if (bookingsRes.ok) {
        const data = (await bookingsRes.json()) as { items: BookingRow[] };
        setRows(data.items);
      }
      if (summaryRes.ok) {
        const sData = (await summaryRes.json()) as AnalyticsSummary;
        setSummary(sData);
      }
      if (specRes.ok) {
        const spData = (await specRes.json()) as { items: Array<{ id: number; fullName: string }> };
        setSpecialistsList(spData.items);
      }
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter, districtFilter, dateFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Derive compact 7-bucket sparkline points from loaded visits & revenue
  const dailyVisitBuckets = (() => {
    const map = new Map<string, number>();
    for (const r of rows) {
      map.set(r.booking.visitDate, (map.get(r.booking.visitDate) ?? 0) + 1);
    }
    const vals = [...map.entries()].sort((a, b) => a[0].localeCompare(b[0])).map((e) => e[1]);
    return vals.length >= 2 ? vals.slice(-7) : [1, 2, 1, 3, 2, 4, Math.max(1, summary?.visitsTodayCount ?? 1)];
  })();

  const statusCounts = rows.reduce<Record<string, number>>((acc, r) => {
    acc[r.booking.status] = (acc[r.booking.status] ?? 0) + 1;
    return acc;
  }, {});

  async function handleCreateManual(e: React.FormEvent) {
    e.preventDefault();
    setNewError(null);
    setCreating(true);
    try {
      const res = await fetch('/api/admin/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newForm,
          specialistId: newForm.specialistId ? Number(newForm.specialistId) : null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNewError(data.error || 'Не удалось создать заявку');
        return;
      }
      setShowNewModal(false);
      setNewForm((prev) => ({ ...prev, fullName: '', phone: '+998', address: '', adminNote: '' }));
      await loadData();
    } finally {
      setCreating(false);
    }
  }

  return (
    <>
      {/* Top Bar */}
      <div className="px-6 py-4 bg-[#FFFFFF] border-b border-[#D1DBE5] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[#475569]">
            01 / ОПЕРАЦИОННЫЙ ЦЕНТР
          </div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#0B0E14]">
            Реестр заявок и выездов
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="h-9 px-3 border border-[#D1DBE5] bg-[#FFFFFF] text-[13px] rounded-[2px] hover:border-[#0B0E14] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
            Обновить
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="h-9 px-4 bg-[#0B6E99] text-[#FFFFFF] text-[13px] font-medium rounded-[2px] hover:bg-[#0B0E14] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              Новая заявка
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div
        className={`grid grid-cols-2 ${
          showFinance ? 'lg:grid-cols-4' : 'lg:grid-cols-2'
        } bg-[#FFFFFF] border-b border-[#D1DBE5]`}
      >
        <div className="p-4 border-b lg:border-b-0 border-r border-[#D1DBE5] flex items-center justify-between gap-2">
          <div>
            <div className="text-[12px] text-[#475569]">Выезды сегодня</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono-tabular text-[24px] font-semibold text-[#0B0E14]">
                {summary?.visitsTodayCount ?? 0}
              </span>
              {summary?.nearestTodaySlot && (
                <span className="font-mono-tabular text-[12px] text-[#0B6E99]">
                  ближ. {summary.nearestTodaySlot.replace('-', '–')}
                </span>
              )}
            </div>
          </div>
          <MiniSparkline points={dailyVisitBuckets} color="#0B6E99" />
        </div>
        <div className={`p-4 border-b lg:border-b-0 ${showFinance ? 'lg:border-r' : ''} border-[#D1DBE5]`}>
          <div className="text-[12px] text-[#475569]">Новые заявки</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono-tabular text-[24px] font-semibold text-[#B4690E]">
              {summary?.newBookingsCount ?? 0}
            </span>
            <span className="text-[12px] text-[#475569]">требуют подтверждения</span>
          </div>
        </div>
        {showFinance && (
          <>
            <div className="p-4 border-r border-[#D1DBE5]">
              <div className="text-[12px] text-[#475569]">Выручка за месяц</div>
              <div className="mt-1 font-mono-tabular text-[20px] font-semibold text-[#0B0E14]">
                {formatUzs(summary?.totalRevenueUzs ?? 0)}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[12px] text-[#475569]">Остаток к доплате</div>
              <div className="mt-1 font-mono-tabular text-[20px] font-semibold text-[#1F6E43]">
                {formatUzs(summary?.remainingBalanceUzs ?? 0)}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Filter Bar */}
      <div className="px-6 py-3 bg-[#F4F7FA] border-b border-[#D1DBE5] flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="w-4 h-4 text-[#475569] absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            ref={searchInputRef}
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Поиск по ID, имени, телефону или адресу..."
            className="w-full h-9 pl-9 pr-14 bg-[#FFFFFF] border border-[#D1DBE5] rounded-[2px] text-[13px] focus:outline-none focus:border-[#0B0E14]"
          />
          <kbd className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 font-mono-tabular text-[10px] px-1.5 py-0.5 bg-[#F4F7FA] border border-[#D1DBE5] text-[#475569] rounded-[2px]">
            Ctrl K
          </kbd>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-2.5 bg-[#FFFFFF] border border-[#D1DBE5] rounded-[2px] text-[13px]"
        >
          <option value="ALL">Все статусы</option>
          {BOOKING_STATUSES.map((st) => (
            <option key={st} value={st}>
              {STATUS_LABELS[st].ru}
            </option>
          ))}
        </select>
        <select
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          className="h-9 px-2.5 bg-[#FFFFFF] border border-[#D1DBE5] rounded-[2px] text-[13px]"
        >
          <option value="ALL">Все районы</option>
          {TASHKENT_DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {DISTRICT_LABELS[d].ru}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="h-9 px-2.5 bg-[#FFFFFF] border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px]"
        />
        {(q || statusFilter !== 'ALL' || districtFilter !== 'ALL' || dateFilter) && (
          <button
            type="button"
            onClick={() => {
              setQ('');
              setStatusFilter('ALL');
              setDistrictFilter('ALL');
              setDateFilter('');
            }}
            className="h-9 px-2.5 text-[12px] text-[#475569] hover:text-[#0B0E14] cursor-pointer"
          >
            Сбросить
          </button>
        )}
      </div>

      {/* Pipeline Status Strip + High-Density Bookings Table */}
      <div className="p-6 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          {(['NEW', 'CONFIRMED', 'MEASURED', 'IN_PRODUCTION', 'INSTALLED'] as const).map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(active ? 'ALL' : st)}
                className={`px-2.5 py-1 border rounded-[2px] inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B0E14] text-[#FFFFFF] border-[#0B0E14]'
                    : 'bg-[#FFFFFF] text-[#0B0E14] border-[#D1DBE5] hover:border-[#0B6E99]'
                }`}
              >
                <span>{STATUS_LABELS[st].ru}</span>
                <span className="font-mono-tabular font-semibold opacity-75">
                  {statusCounts[st] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="bg-[#FFFFFF] border border-[#D1DBE5] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="border-b border-[#D1DBE5] bg-[#F4F7FA] text-[11px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
                <th className="px-3.5 py-2.5">ID</th>
                <th className="px-3.5 py-2.5">Дата / Слот</th>
                <th className="px-3.5 py-2.5">Клиент и телефон</th>
                <th className="px-3.5 py-2.5">Район / Адрес</th>
                <th className="px-3.5 py-2.5">Специалист</th>
                <th className="px-3.5 py-2.5">Статус</th>
                {showFinance && (
                  <th className="px-3.5 py-2.5 text-right">Сумма / Аванс</th>
                )}
                <th className="px-3.5 py-2.5">Канал</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D1DBE5] text-[13px]">
              {loading && rows.length === 0 ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="h-[44px] animate-pulse">
                    <td colSpan={showFinance ? 8 : 7} className="px-3.5 py-2.5">
                      <div className="h-4 bg-[#EBF1F6] rounded-[2px] w-full" />
                    </td>
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={showFinance ? 8 : 7} className="px-4 py-8 text-center text-[#475569]">
                    Заявки по заданным фильтрам не найдены.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const total = Number(row.accounting?.totalAmountUzs ?? 0);
                  const prepay = Number(row.accounting?.prepaymentUzs ?? 0);
                  const isActiveRow = selectedId === row.booking.id;
                  return (
                    <tr
                      key={row.booking.id}
                      onClick={() => setSelectedId(row.booking.id)}
                      className={`h-[44px] cursor-pointer transition-colors duration-75 ${
                        isActiveRow
                          ? 'bg-[#0B6E99]/8 shadow-[inset_2px_0_0_#0B6E99]'
                          : 'hover:bg-[#EBF1F6]/70'
                      }`}
                    >
                      <td className="px-3.5 py-2 font-mono-tabular font-medium text-[#0B0E14]">
                        #{row.booking.id}
                      </td>
                      <td className="px-3.5 py-2 font-mono-tabular whitespace-nowrap">
                        <span>{formatDateDots(row.booking.visitDate)}</span>
                        <span className="text-[#475569] ml-1.5">
                          {row.booking.timeSlot.replace('-', '–')}
                        </span>
                      </td>
                      <td className="px-3.5 py-2">
                        <div className="font-medium text-[#0B0E14] leading-tight">
                          {row.client.fullName}
                        </div>
                        <div className="font-mono-tabular text-[12px] text-[#475569]">
                          {formatPhoneDisplay(row.client.phone)}
                        </div>
                      </td>
                      <td className="px-3.5 py-2 max-w-[240px]">
                        <div className="text-[#0B0E14] truncate">
                          {DISTRICT_LABELS[row.booking.district as keyof typeof DISTRICT_LABELS]
                            ?.ru || row.booking.district}
                        </div>
                        <div className="text-[12px] text-[#475569] truncate">
                          {row.booking.address}
                        </div>
                      </td>
                      <td className="px-3.5 py-2 text-[12px] whitespace-nowrap">
                        {row.specialist ? (
                          <span className="font-medium text-[#0B0E14]">
                            {row.specialist.fullName}
                          </span>
                        ) : (
                          <span className="text-[#475569]">Не назначен</span>
                        )}
                      </td>
                      <td className="px-3.5 py-2">
                        <span
                          className={`inline-block px-2 py-0.5 text-[11px] font-medium border rounded-[2px] whitespace-nowrap ${getStatusBadgeStyle(
                            row.booking.status
                          )}`}
                        >
                          {STATUS_LABELS[row.booking.status].ru}
                        </span>
                      </td>
                      {showFinance && (
                        <td className="px-3.5 py-2 text-right font-mono-tabular whitespace-nowrap">
                          <div className="text-[#0B0E14]">
                            {total > 0 ? formatUzs(total) : '—'}
                          </div>
                          {prepay > 0 && (
                            <div className="text-[11px] text-[#1F6E43]">
                              ав. {formatUzs(prepay)}
                            </div>
                          )}
                        </td>
                      )}
                      <td className="px-3.5 py-2 whitespace-nowrap">
                        <div className="text-[12px] text-[#0B0E14]">
                          {SOURCE_LABELS[row.booking.source].ru}
                        </div>
                        {!row.client.telegramId && (
                          <div
                            title="Нет Telegram — требуется звонок"
                            className="inline-flex items-center gap-1 text-[11px] text-[#B4690E]"
                          >
                            <AlertTriangle className="w-3 h-3" strokeWidth={1.5} />
                            Нет TG
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slide-over Editing Drawer */}
      <BookingDrawer
        bookingId={selectedId}
        onClose={() => setSelectedId(null)}
        onSaved={loadData}
      />

      {/* Manual Booking Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0E14]/40 p-4">
          <div className="w-full max-w-[480px] bg-[#FFFFFF] border border-[#D1DBE5]">
            <div className="px-5 py-3.5 border-b border-[#D1DBE5] flex items-center justify-between bg-[#F4F7FA]">
              <h2 className="text-[15px] font-semibold">Ручное создание заявки</h2>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-1 hover:text-[#0B6E99] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            <form onSubmit={handleCreateManual} className="p-5 space-y-3">
              {newError && (
                <div className="p-2.5 border border-[#B42318] text-[#B42318] text-[12px]">
                  {newError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">Имя клиента</label>
                  <input
                    required
                    type="text"
                    value={newForm.fullName}
                    onChange={(e) => setNewForm({ ...newForm, fullName: e.target.value })}
                    className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">Телефон (+998)</label>
                  <input
                    required
                    type="text"
                    value={newForm.phone}
                    onChange={(e) => setNewForm({ ...newForm, phone: e.target.value })}
                    className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">Дата выезда</label>
                  <input
                    required
                    type="date"
                    value={newForm.visitDate}
                    onChange={(e) => setNewForm({ ...newForm, visitDate: e.target.value })}
                    className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">Слот</label>
                  <select
                    value={newForm.timeSlot}
                    onChange={(e) => setNewForm({ ...newForm, timeSlot: e.target.value })}
                    className="w-full h-9 px-2 border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px] bg-[#FFFFFF]"
                  >
                    <option value="09:00-11:00">09:00–11:00</option>
                    <option value="11:00-13:00">11:00–13:00</option>
                    <option value="14:00-16:00">14:00–16:00</option>
                    <option value="16:00-18:00">16:00–18:00</option>
                    <option value="18:00-20:00">18:00–20:00</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">Район</label>
                  <select
                    value={newForm.district}
                    onChange={(e) =>
                      setNewForm({
                        ...newForm,
                        district: e.target.value as (typeof TASHKENT_DISTRICTS)[number],
                      })
                    }
                    className="w-full h-9 px-2 border border-[#D1DBE5] rounded-[2px] text-[13px] bg-[#FFFFFF]"
                  >
                    {TASHKENT_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {DISTRICT_LABELS[d].ru}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">Язык клиента</label>
                  <select
                    value={newForm.language}
                    onChange={(e) =>
                      setNewForm({ ...newForm, language: e.target.value as ClientLanguage })
                    }
                    className="w-full h-9 px-2 border border-[#D1DBE5] rounded-[2px] text-[13px] bg-[#FFFFFF]"
                  >
                    <option value="ru">Русский (RU)</option>
                    <option value="uz">O&apos;zbekcha (UZ)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-[#475569] mb-1">Адрес</label>
                <input
                  required
                  type="text"
                  value={newForm.address}
                  onChange={(e) => setNewForm({ ...newForm, address: e.target.value })}
                  className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] text-[13px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">Система</label>
                  <select
                    value={newForm.productInterest}
                    onChange={(e) =>
                      setNewForm({ ...newForm, productInterest: e.target.value as ProductInterest })
                    }
                    className="w-full h-9 px-2 border border-[#D1DBE5] rounded-[2px] text-[13px] bg-[#FFFFFF]"
                  >
                    {PRODUCT_INTERESTS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">Специалист</label>
                  <select
                    value={newForm.specialistId}
                    onChange={(e) =>
                      setNewForm({
                        ...newForm,
                        specialistId: e.target.value ? Number(e.target.value) : '',
                      })
                    }
                    className="w-full h-9 px-2 border border-[#D1DBE5] rounded-[2px] text-[13px] bg-[#FFFFFF]"
                  >
                    <option value="">Любой свободный</option>
                    {specialistsList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="h-9 px-4 border border-[#D1DBE5] text-[13px] rounded-[2px] cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="h-9 px-5 bg-[#0B0E14] text-[#FFFFFF] text-[13px] font-medium rounded-[2px] hover:bg-[#0B6E99] cursor-pointer"
                >
                  {creating ? 'Создание...' : 'Создать заявку'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default function AdminDashboardPage() {
  const params = useParams<{ adminSlug: string }>();
  return (
    <AdminShell adminSlug={params.adminSlug}>
      <BookingsDashboardContent />
    </AdminShell>
  );
}
