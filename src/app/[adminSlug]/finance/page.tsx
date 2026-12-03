'use client';

import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { AdminShell, useAdminSession } from '@/components/admin/AdminShell';
import { BookingDrawer } from '@/components/admin/BookingDrawer';
import { canAccessFinance } from '@/lib/rbac';
import {
  DISTRICT_LABELS,
  formatDateDots,
  formatUzs,
  PAYMENT_STATUS_LABELS,
} from '@/lib/constants';
import type { PaymentStatus } from '@/db/schema';

interface AnalyticsData {
  period: string;
  nonCanceledCount: number;
  convertedOrdersCount: number;
  conversionRate: number;
  totalRevenueUzs: number;
  totalPrepaymentUzs: number;
  remainingBalanceUzs: number;
  totalMaterialCostUzs: number;
  netMarginUzs: number;
  totalAreaSqm: number;
  totalWindows: number;
  byDistrict: Record<string, { count: number; revenueUzs: number }>;
}

interface FinanceRow {
  booking: {
    id: number;
    visitDate: string;
    district: string;
    status: string;
  };
  client: {
    fullName: string;
    phone: string;
  };
  accounting: {
    windowsCount: number;
    totalAreaSqm: string;
    fabricCode: string | null;
    totalAmountUzs: number;
    prepaymentUzs: number;
    materialCostUzs: number;
    paymentStatus: PaymentStatus;
  } | null;
}

const PERIODS = [
  { id: 'day', label: 'Сегодня' },
  { id: 'week', label: 'Неделя' },
  { id: 'month', label: 'Месяц' },
  { id: 'all', label: 'Все время' },
] as const;

function FinanceContent() {
  const { user, loading: sessionLoading } = useAdminSession();
  const allowed = user ? canAccessFinance(user.role) : false;
  const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'all'>('month');
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [rows, setRows] = useState<FinanceRow[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const loadFinance = useCallback(async () => {
    const [aRes, bRes] = await Promise.all([
      fetch(`/api/admin/analytics/summary?period=${period}`),
      fetch('/api/admin/bookings'),
    ]);
    if (aRes.ok) {
      setAnalytics((await aRes.json()) as AnalyticsData);
    }
    if (bRes.ok) {
      const bData = (await bRes.json()) as { items: FinanceRow[] };
      setRows(bData.items.filter((r) => r.booking.status !== 'CANCELED'));
    }
  }, [period]);

  useEffect(() => {
    if (!sessionLoading && allowed) {
      loadFinance();
    }
  }, [sessionLoading, allowed, loadFinance]);

  const districtEntries = analytics
    ? Object.entries(analytics.byDistrict).sort((a, b) => b[1].revenueUzs - a[1].revenueUzs)
    : [];

  if (sessionLoading) {
    return <div className="p-6 text-[13px] text-[#475569]">Проверка прав доступа...</div>;
  }

  if (!allowed) {
    return (
      <div className="p-6">
        <div className="p-6 bg-[#FFFFFF] border border-[#D1DBE5] max-w-xl">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[#B42318]">
            403 / ДОСТУП ОГРАНИЧЕН
          </div>
          <h1 className="text-[18px] font-semibold mt-1">
            Финансовый раздел доступен только владельцу
          </h1>
          <p className="text-[13px] text-[#475569] mt-2">
            Выручка, авансы, себестоимость и чистая маржа скрыты для ролей «Клиент» и «Менеджер».
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="px-6 py-4 bg-[#FFFFFF] border-b border-[#D1DBE5] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[#475569]">
            04 / ФИНАНСОВЫЙ И ПРОИЗВОДСТВЕННЫЙ УЧЕТ
          </div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em]">
            Выручка, авансы и чистая маржа
          </h1>
        </div>
        <div className="flex border border-[#D1DBE5] bg-[#FFFFFF]">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`px-3.5 h-9 text-[13px] font-medium border-r last:border-r-0 border-[#D1DBE5] cursor-pointer ${
                period === p.id
                  ? 'bg-[#0B0E14] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] text-[#0B0E14] hover:bg-[#EBF1F6]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-6 bg-[#FFFFFF] border-b border-[#D1DBE5]">
        <div className="p-4 border-b lg:border-b-0 border-r border-[#D1DBE5]">
          <div className="text-[11px] uppercase tracking-[0.04em] text-[#475569]">Выручка</div>
          <div className="mt-1 font-mono-tabular text-[17px] font-semibold">
            {formatUzs(analytics?.totalRevenueUzs ?? 0)}
          </div>
        </div>
        <div className="p-4 border-b lg:border-b-0 lg:border-r border-[#D1DBE5]">
          <div className="text-[11px] uppercase tracking-[0.04em] text-[#475569]">Получено (авансы)</div>
          <div className="mt-1 font-mono-tabular text-[17px] font-semibold text-[#1F6E43]">
            {formatUzs(analytics?.totalPrepaymentUzs ?? 0)}
          </div>
        </div>
        <div className="p-4 border-b lg:border-b-0 border-r border-[#D1DBE5]">
          <div className="text-[11px] uppercase tracking-[0.04em] text-[#475569]">Долг / Остаток</div>
          <div className="mt-1 font-mono-tabular text-[17px] font-semibold text-[#B4690E]">
            {formatUzs(analytics?.remainingBalanceUzs ?? 0)}
          </div>
        </div>
        <div className="p-4 border-b lg:border-b-0 lg:border-r border-[#D1DBE5]">
          <div className="text-[11px] uppercase tracking-[0.04em] text-[#475569]">Себестоимость</div>
          <div className="mt-1 font-mono-tabular text-[17px] font-semibold">
            {formatUzs(analytics?.totalMaterialCostUzs ?? 0)}
          </div>
        </div>
        <div className="p-4 border-r border-[#D1DBE5]">
          <div className="text-[11px] uppercase tracking-[0.04em] text-[#475569]">Чистая маржа</div>
          <div className="mt-1 font-mono-tabular text-[17px] font-semibold text-[#1F6E43]">
            {formatUzs(analytics?.netMarginUzs ?? 0)}
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] uppercase tracking-[0.04em] text-[#475569]">
            Замер → Заказ
          </div>
          <div className="mt-1 font-mono-tabular text-[17px] font-semibold text-[#0B6E99]">
            {analytics?.conversionRate ?? 0}%{' '}
            <span className="text-[12px] text-[#475569] font-normal">
              ({analytics?.convertedOrdersCount ?? 0}/{analytics?.nonCanceledCount ?? 0})
            </span>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Production & District Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-[#FFFFFF] border border-[#D1DBE5] p-5 space-y-2">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
              Объем производства
            </h2>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="p-3 bg-[#F4F7FA] border border-[#D1DBE5]">
                <div className="text-[11px] text-[#475569]">Площадь полотен</div>
                <div className="font-mono-tabular text-[20px] font-semibold mt-0.5">
                  {analytics?.totalAreaSqm ?? 0} м²
                </div>
              </div>
              <div className="p-3 bg-[#F4F7FA] border border-[#D1DBE5]">
                <div className="text-[11px] text-[#475569]">Количество створок</div>
                <div className="font-mono-tabular text-[20px] font-semibold mt-0.5">
                  {analytics?.totalWindows ?? 0} шт.
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 bg-[#FFFFFF] border border-[#D1DBE5] p-5">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.05em] text-[#475569] mb-3">
              Разбивка по районам Ташкента
            </h2>
            {districtEntries.length === 0 ? (
              <div className="text-[13px] text-[#475569]">Нет данных за выбранный период.</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(() => {
                  const maxRev = Math.max(1, ...districtEntries.map(([, v]) => v.revenueUzs));
                  return districtEntries.map(([dist, info]) => {
                    const pct = Math.max(4, Math.round((info.revenueUzs / maxRev) * 100));
                    return (
                      <div
                        key={dist}
                        className="px-3 py-2 border border-[#D1DBE5] space-y-1.5 text-[13px]"
                      >
                        <div className="flex items-center justify-between">
                          <span>
                            {DISTRICT_LABELS[dist as keyof typeof DISTRICT_LABELS]?.ru || dist}{' '}
                            <span className="font-mono-tabular text-[#475569]">({info.count})</span>
                          </span>
                          <span className="font-mono-tabular font-medium">
                            {formatUzs(info.revenueUzs)}
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-[#EBF1F6] overflow-hidden">
                          <div
                            className="h-full bg-[#0B6E99] transition-all duration-300"
                            style={{ width: `${info.revenueUzs > 0 ? pct : 0}%` }}
                          />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            )}
          </div>
        </div>

        {/* Orders Accounting Ledger */}
        <div className="bg-[#FFFFFF] border border-[#D1DBE5] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[880px]">
            <thead>
              <tr className="border-b border-[#D1DBE5] bg-[#F4F7FA] text-[11px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
                <th className="px-4 py-2.5">Заявка</th>
                <th className="px-4 py-2.5">Клиент</th>
                <th className="px-4 py-2.5">Ткань / Площадь</th>
                <th className="px-4 py-2.5 text-right">Сумма</th>
                <th className="px-4 py-2.5 text-right">Аванс</th>
                <th className="px-4 py-2.5 text-right">Остаток</th>
                <th className="px-4 py-2.5 text-right">Маржа</th>
                <th className="px-4 py-2.5">Оплата</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D1DBE5] text-[13px]">
              {rows.map((r) => {
                const total = Number(r.accounting?.totalAmountUzs ?? 0);
                const prepay = Number(r.accounting?.prepaymentUzs ?? 0);
                const cost = Number(r.accounting?.materialCostUzs ?? 0);
                const rest = Math.max(0, total - prepay);
                const margin = total - cost;
                const pStatus = r.accounting?.paymentStatus ?? 'unpaid';

                return (
                  <tr
                    key={r.booking.id}
                    onClick={() => setSelectedId(r.booking.id)}
                    className="h-[44px] hover:bg-[#EBF1F6]/60 cursor-pointer"
                  >
                    <td className="px-4 py-2 font-mono-tabular">
                      <span className="font-medium">#{r.booking.id}</span>
                      <span className="text-[#475569] ml-2">
                        {formatDateDots(r.booking.visitDate)}
                      </span>
                    </td>
                    <td className="px-4 py-2">{r.client.fullName}</td>
                    <td className="px-4 py-2 font-mono-tabular text-[12px] text-[#475569]">
                      {r.accounting?.fabricCode || '—'} · {r.accounting?.totalAreaSqm || '0'} м²
                    </td>
                    <td className="px-4 py-2 text-right font-mono-tabular">
                      {formatUzs(total)}
                    </td>
                    <td className="px-4 py-2 text-right font-mono-tabular text-[#1F6E43]">
                      {formatUzs(prepay)}
                    </td>
                    <td className="px-4 py-2 text-right font-mono-tabular text-[#B4690E]">
                      {formatUzs(rest)}
                    </td>
                    <td className="px-4 py-2 text-right font-mono-tabular font-medium">
                      {formatUzs(margin)}
                    </td>
                    <td className="px-4 py-2 text-[12px]">
                      {PAYMENT_STATUS_LABELS[pStatus].ru}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <BookingDrawer
        bookingId={selectedId}
        onClose={() => setSelectedId(null)}
        onSaved={loadFinance}
      />
    </>
  );
}

export default function AdminFinancePage() {
  const params = useParams<{ adminSlug: string }>();
  return (
    <AdminShell adminSlug={params.adminSlug}>
      <FinanceContent />
    </AdminShell>
  );
}
