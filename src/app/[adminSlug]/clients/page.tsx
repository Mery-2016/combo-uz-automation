'use client';

import { AlertTriangle, Check, Search } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { AdminShell, useAdminSession } from '@/components/admin/AdminShell';
import { canAccessFinance, canViewClients } from '@/lib/rbac';
import {
  DISTRICT_LABELS,
  formatDateDots,
  formatPhoneDisplay,
  formatUzs,
} from '@/lib/constants';

interface ClientRow {
  id: string;
  fullName: string;
  phone: string;
  telegramId: number | null;
  telegramUsername: string | null;
  language: 'ru' | 'uz';
  defaultDistrict: string | null;
  defaultAddress: string | null;
  stats: {
    bookingsCount: number;
    totalSpentUzs: number;
    lastVisitDate: string | null;
  };
}

function ClientsContent() {
  const { user, loading: sessionLoading } = useAdminSession();
  const allowed = user ? canViewClients(user.role) : false;
  const showFinance = user ? canAccessFinance(user.role) : false;
  const [items, setItems] = useState<ClientRow[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const loadClients = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set('q', q.trim());
      const res = await fetch(`/api/admin/clients?${sp.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as { items: ClientRow[] };
        setItems(data.items);
      }
    } finally {
      setLoading(false);
    }
  }, [q]);

  useEffect(() => {
    if (!sessionLoading && allowed) {
      loadClients();
    } else if (!sessionLoading) {
      setLoading(false);
    }
  }, [sessionLoading, allowed, loadClients]);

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
            База клиентов недоступна для роли «Клиент»
          </h1>
          <p className="text-[13px] text-[#475569] mt-2">
            Персональные данные клиентов открыты только для менеджеров и владельца.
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
            03 / ЕДИНАЯ CRM-БАЗА
          </div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em]">
            База клиентов ({items.length})
          </h1>
        </div>
        <div className="relative w-full sm:w-[320px]">
          <Search
            className="w-4 h-4 text-[#475569] absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Имя, телефон или адрес..."
            className="w-full h-9 pl-9 pr-3 bg-[#FFFFFF] border border-[#D1DBE5] rounded-[2px] text-[13px] focus:outline-none focus:border-[#0B0E14]"
          />
        </div>
      </div>

      <div className="p-6">
        <div className="bg-[#FFFFFF] border border-[#D1DBE5] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-[#D1DBE5] bg-[#F4F7FA] text-[11px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
                <th className="px-4 py-2.5">Клиент</th>
                <th className="px-4 py-2.5">Телефон</th>
                <th className="px-4 py-2.5">Язык</th>
                <th className="px-4 py-2.5">Район / Адрес</th>
                <th className="px-4 py-2.5">Telegram</th>
                <th className="px-4 py-2.5 text-right">Заявок</th>
                {showFinance && (
                  <th className="px-4 py-2.5 text-right">Оборот (UZS)</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D1DBE5] text-[13px]">
              {loading && items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#475569]">
                    Загрузка клиентов...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#475569]">
                    Клиенты не найдены.
                  </td>
                </tr>
              ) : (
                items.map((c) => (
                  <tr key={c.id} className="h-[44px] hover:bg-[#EBF1F6]/50">
                    <td className="px-4 py-2 font-medium text-[#0B0E14]">{c.fullName}</td>
                    <td className="px-4 py-2 font-mono-tabular">
                      <a href={`tel:${c.phone}`} className="hover:text-[#0B6E99]">
                        {formatPhoneDisplay(c.phone)}
                      </a>
                    </td>
                    <td className="px-4 py-2 font-mono-tabular uppercase text-[12px]">
                      {c.language}
                    </td>
                    <td className="px-4 py-2 max-w-[260px]">
                      <div className="truncate text-[#0B0E14]">
                        {c.defaultDistrict
                          ? DISTRICT_LABELS[c.defaultDistrict as keyof typeof DISTRICT_LABELS]?.ru ||
                            c.defaultDistrict
                          : '—'}
                      </div>
                      <div className="truncate text-[12px] text-[#475569]">
                        {c.defaultAddress || ''}
                      </div>
                    </td>
                    <td className="px-4 py-2">
                      {c.telegramId ? (
                        <span className="inline-flex items-center gap-1 text-[12px] text-[#1F6E43]">
                          <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                          {c.telegramUsername ? `@${c.telegramUsername}` : 'Подключен'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[12px] text-[#B4690E]">
                          <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.5} />
                          Нет Telegram
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-right font-mono-tabular">
                      <div>{c.stats.bookingsCount}</div>
                      {c.stats.lastVisitDate && (
                        <div className="text-[11px] text-[#475569]">
                          посл. {formatDateDots(c.stats.lastVisitDate)}
                        </div>
                      )}
                    </td>
                    {showFinance && (
                      <td className="px-4 py-2 text-right font-mono-tabular font-medium">
                        {formatUzs(c.stats.totalSpentUzs)}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

export default function AdminClientsPage() {
  const params = useParams<{ adminSlug: string }>();
  return (
    <AdminShell adminSlug={params.adminSlug}>
      <ClientsContent />
    </AdminShell>
  );
}
