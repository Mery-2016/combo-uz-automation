'use client';

import { Trash2 } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BookingDrawer } from '@/components/admin/BookingDrawer';
import { formatDateDots, formatDateShort, getTashkentNow } from '@/lib/constants';

interface SlotRule {
  id: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  maxBookings: number;
  isActive: boolean;
}

interface SlotOverride {
  id: number;
  overrideDate: string;
  timeSlot: string | null;
  maxBookings: number;
  reason: string | null;
}

interface ScheduledBooking {
  booking: {
    id: number;
    visitDate: string;
    timeSlot: string;
    district: string;
    address: string;
    status: string;
  };
  client: {
    fullName: string;
    phone: string;
  };
}

const WEEKDAY_NAMES = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];

export default function AdminSchedulePage() {
  const params = useParams<{ adminSlug: string }>();
  const [rules, setRules] = useState<SlotRule[]>([]);
  const [overrides, setOverrides] = useState<SlotOverride[]>([]);
  const [bookingsList, setBookingsList] = useState<ScheduledBooking[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [overrideDate, setOverrideDate] = useState(getTashkentNow().dateStr);
  const [overrideSlot, setOverrideSlot] = useState<string>('');
  const [overrideMax, setOverrideMax] = useState(0);
  const [overrideReason, setOverrideReason] = useState('');

  const loadAll = useCallback(async () => {
    const [rulesRes, bookingsRes] = await Promise.all([
      fetch('/api/admin/slots/rules'),
      fetch('/api/admin/bookings'),
    ]);
    if (rulesRes.ok) {
      const data = (await rulesRes.json()) as {
        rules: SlotRule[];
        overrides: SlotOverride[];
      };
      setRules(data.rules);
      setOverrides(data.overrides);
    }
    if (bookingsRes.ok) {
      const bData = (await bookingsRes.json()) as { items: ScheduledBooking[] };
      setBookingsList(bData.items.filter((i) => i.booking.status !== 'CANCELED'));
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function toggleRule(rule: SlotRule) {
    await fetch('/api/admin/slots/rules', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_rule',
        id: rule.id,
        maxBookings: rule.maxBookings,
        isActive: !rule.isActive,
      }),
    });
    await loadAll();
  }

  async function updateRuleCapacity(rule: SlotRule, nextMax: number) {
    await fetch('/api/admin/slots/rules', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_rule',
        id: rule.id,
        maxBookings: Math.max(0, nextMax),
        isActive: rule.isActive,
      }),
    });
    await loadAll();
  }

  async function handleAddOverride(e: React.FormEvent) {
    e.preventDefault();
    await fetch('/api/admin/slots/rules', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add_override',
        overrideDate,
        timeSlot: overrideSlot || null,
        maxBookings: Number(overrideMax) || 0,
        reason: overrideReason || null,
      }),
    });
    setOverrideReason('');
    await loadAll();
  }

  async function handleDeleteOverride(id: number) {
    await fetch('/api/admin/slots/rules', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_override', id }),
    });
    await loadAll();
  }

  // Group active bookings by date
  const groupedByDate = bookingsList.reduce<Record<string, ScheduledBooking[]>>((acc, item) => {
    const d = item.booking.visitDate;
    if (!acc[d]) acc[d] = [];
    acc[d].push(item);
    return acc;
  }, {});
  const sortedDates = Object.keys(groupedByDate).sort();

  const rulesByDay = [1, 2, 3, 4, 5, 6, 0].map((day) => ({
    day,
    label: WEEKDAY_NAMES[day],
    items: rules.filter((r) => r.dayOfWeek === day),
  }));

  return (
    <AdminShell adminSlug={params.adminSlug}>
      <div className="px-6 py-4 bg-[#FFFFFF] border-b border-[#D8D5CE]">
        <div className="font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[#5B5E66]">
          02 / ГРАФИК РАБОТЫ ЗАМЕРЩИКОВ
        </div>
        <h1 className="text-[20px] font-semibold tracking-[-0.02em]">
          Календарь выездов и управление слотами
        </h1>
      </div>

      <div className="p-6 space-y-8">
        {/* Scheduled Visits Grid */}
        <section className="space-y-3">
          <h2 className="text-[14px] font-semibold uppercase tracking-[0.04em] text-[#16171A]">
            Сетка запланированных выездов (нажмите для переноса в 2 клика)
          </h2>
          {sortedDates.length === 0 ? (
            <div className="p-6 bg-[#FFFFFF] border border-[#D8D5CE] text-[13px] text-[#5B5E66]">
              Активных выездов пока нет.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {sortedDates.map((d) => (
                <div key={d} className="bg-[#FFFFFF] border border-[#D8D5CE]">
                  <div className="px-4 py-2.5 bg-[#F7F6F2] border-b border-[#D8D5CE] flex items-center justify-between">
                    <span className="font-mono-tabular text-[13px] font-semibold">
                      {formatDateShort(d, 'ru')}
                    </span>
                    <span className="font-mono-tabular text-[12px] text-[#5B5E66]">
                      {groupedByDate[d].length} выезд(а)
                    </span>
                  </div>
                  <div className="divide-y divide-[#D8D5CE]">
                    {groupedByDate[d]
                      .sort((a, b) => a.booking.timeSlot.localeCompare(b.booking.timeSlot))
                      .map((item) => (
                        <button
                          key={item.booking.id}
                          type="button"
                          onClick={() => setSelectedId(item.booking.id)}
                          className="w-full px-4 py-2.5 text-left hover:bg-[#EFECE6]/60 flex items-start justify-between gap-2 cursor-pointer"
                        >
                          <div>
                            <div className="font-mono-tabular text-[12px] font-semibold text-[#B84A24]">
                              {item.booking.timeSlot.replace('-', '–')} · #{item.booking.id}
                            </div>
                            <div className="text-[13px] font-medium text-[#16171A]">
                              {item.client.fullName}
                            </div>
                            <div className="text-[12px] text-[#5B5E66]">
                              {item.booking.district}, {item.booking.address}
                            </div>
                          </div>
                        </button>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Weekly Slot Rules Matrix */}
        <section className="space-y-3">
          <h2 className="text-[14px] font-semibold uppercase tracking-[0.04em] text-[#16171A]">
            Недельная матрица слотов (лимит замерщиков на интервал)
          </h2>
          <div className="bg-[#FFFFFF] border border-[#D8D5CE] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-[#D8D5CE] bg-[#F7F6F2] text-[11px] font-semibold uppercase tracking-[0.05em] text-[#5B5E66]">
                  <th className="px-4 py-2.5">День недели</th>
                  <th className="px-4 py-2.5">09:00–11:00</th>
                  <th className="px-4 py-2.5">11:00–13:00</th>
                  <th className="px-4 py-2.5">14:00–16:00</th>
                  <th className="px-4 py-2.5">16:00–18:00</th>
                  <th className="px-4 py-2.5">18:00–20:00</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8D5CE] text-[13px]">
                {rulesByDay.map((dayGroup) => (
                  <tr key={dayGroup.day}>
                    <td className="px-4 py-3 font-medium text-[#16171A]">{dayGroup.label}</td>
                    {dayGroup.items.map((rule) => (
                      <td key={rule.id} className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleRule(rule)}
                            className={`px-2 py-0.5 text-[11px] font-mono-tabular border rounded-[2px] cursor-pointer ${
                              rule.isActive
                                ? 'bg-[#16171A] text-[#FFFFFF] border-[#16171A]'
                                : 'bg-[#EFECE6] text-[#5B5E66] border-[#D8D5CE]'
                            }`}
                          >
                            {rule.isActive ? 'ВКЛ' : 'ВЫКЛ'}
                          </button>
                          <input
                            type="number"
                            min={0}
                            max={10}
                            value={rule.maxBookings}
                            onChange={(e) => updateRuleCapacity(rule, Number(e.target.value))}
                            title="Лимит заявок на слот"
                            className="w-12 h-7 px-1.5 border border-[#D8D5CE] rounded-[2px] font-mono-tabular text-[12px] text-center"
                          />
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Date Overrides / Holidays */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleAddOverride}
            className="bg-[#FFFFFF] border border-[#D8D5CE] p-5 space-y-3"
          >
            <h2 className="text-[14px] font-semibold uppercase tracking-[0.04em]">
              Блокировка даты или исключение
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#5B5E66] mb-1">Дата</label>
                <input
                  type="date"
                  required
                  value={overrideDate}
                  onChange={(e) => setOverrideDate(e.target.value)}
                  className="w-full h-9 px-2.5 border border-[#D8D5CE] rounded-[2px] font-mono-tabular text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#5B5E66] mb-1">
                  Слот (пусто = весь день)
                </label>
                <select
                  value={overrideSlot}
                  onChange={(e) => setOverrideSlot(e.target.value)}
                  className="w-full h-9 px-2 border border-[#D8D5CE] rounded-[2px] font-mono-tabular text-[13px] bg-[#FFFFFF]"
                >
                  <option value="">Весь день</option>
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
                <label className="block text-[11px] text-[#5B5E66] mb-1">
                  Лимит мест (0 = закрыто)
                </label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={overrideMax}
                  onChange={(e) => setOverrideMax(Number(e.target.value))}
                  className="w-full h-9 px-2.5 border border-[#D8D5CE] rounded-[2px] font-mono-tabular text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#5B5E66] mb-1">Причина</label>
                <input
                  type="text"
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="Выходной / Праздник"
                  className="w-full h-9 px-2.5 border border-[#D8D5CE] rounded-[2px] text-[13px]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="h-9 px-4 bg-[#16171A] text-[#FFFFFF] text-[13px] font-medium rounded-[2px] hover:bg-[#B84A24] cursor-pointer"
            >
              Применить исключение
            </button>
          </form>

          <div className="bg-[#FFFFFF] border border-[#D8D5CE] p-5 space-y-3">
            <h2 className="text-[14px] font-semibold uppercase tracking-[0.04em]">
              Активные исключения ({overrides.length})
            </h2>
            {overrides.length === 0 ? (
              <div className="text-[13px] text-[#5B5E66]">
                Ближайших закрытых дней или исключений нет.
              </div>
            ) : (
              <div className="border border-[#D8D5CE] divide-y divide-[#D8D5CE]">
                {overrides.map((ov) => (
                  <div
                    key={ov.id}
                    className="px-3 py-2.5 flex items-center justify-between text-[13px]"
                  >
                    <div>
                      <span className="font-mono-tabular font-medium">
                        {formatDateDots(ov.overrideDate)}
                      </span>
                      <span className="font-mono-tabular text-[#5B5E66] ml-2">
                        {ov.timeSlot ? ov.timeSlot.replace('-', '–') : 'Весь день'}
                      </span>
                      <span className="ml-2 text-[#B84A24] font-mono-tabular">
                        лимит: {ov.maxBookings}
                      </span>
                      {ov.reason && (
                        <span className="ml-2 text-[#5B5E66]">· {ov.reason}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteOverride(ov.id)}
                      className="p-1 text-[#5B5E66] hover:text-[#B42318] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <BookingDrawer
        bookingId={selectedId}
        onClose={() => setSelectedId(null)}
        onSaved={loadAll}
      />
    </AdminShell>
  );
}
