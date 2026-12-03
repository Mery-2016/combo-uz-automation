'use client';

import {
  AlertTriangle,
  Check,
  MessageSquare,
  Phone,
  Send,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  BOOKING_STATUSES,
  MOUNT_TYPES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  PRODUCT_INTERESTS,
  type BookingStatus,
  type ClientLanguage,
  type MountType,
  type PaymentMethod,
  type PaymentStatus,
  type ProductInterest,
} from '@/db/schema';
import {
  DISTRICT_LABELS,
  formatDateDots,
  formatPhoneDisplay,
  formatUzs,
  MOUNT_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PRODUCT_LABELS,
  STATUS_LABELS,
  TASHKENT_DISTRICTS,
} from '@/lib/constants';
import { canAccessFinance, canManageBookings } from '@/lib/rbac';
import { useAdminSession } from './AdminShell';

export interface AdminBookingDetail {
  booking: {
    id: number;
    clientId: string;
    specialistId: number | null;
    source: 'landing' | 'telegram' | 'manual';
    visitDate: string;
    timeSlot: string;
    district: string;
    address: string;
    productInterest: ProductInterest;
    mountType: MountType | null;
    status: BookingStatus;
    clientNote: string | null;
    adminNote: string | null;
    createdAt: string;
  };
  client: {
    id: string;
    fullName: string;
    phone: string;
    telegramId: number | null;
    telegramUsername: string | null;
    language: ClientLanguage;
  };
  accounting: {
    windowsCount: number;
    totalAreaSqm: string;
    fabricCode: string | null;
    totalAmountUzs: number;
    prepaymentUzs: number;
    materialCostUzs: number;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
  } | null;
  logs?: Array<{
    id: string;
    channel: string;
    eventType: string;
    payloadText: string;
    deliveryStatus: string;
    errorMessage: string | null;
    sentAt: string;
  }>;
}

const TIME_SLOTS = [
  '09:00-11:00',
  '11:00-13:00',
  '14:00-16:00',
  '16:00-18:00',
  '18:00-20:00',
];

function buildPreviewMessage(params: {
  bookingId: number;
  language: ClientLanguage;
  prevDate: string;
  prevSlot: string;
  prevStatus: BookingStatus;
  newDate: string;
  newSlot: string;
  newStatus: BookingStatus;
  address: string;
}): string {
  const timeChanged = params.prevDate !== params.newDate || params.prevSlot !== params.newSlot;
  const statusChanged = params.prevStatus !== params.newStatus;

  if (timeChanged) {
    const oldD = formatDateDots(params.prevDate);
    const newD = formatDateDots(params.newDate);
    const oldS = params.prevSlot.replace('-', '–');
    const newS = params.newSlot.replace('-', '–');
    if (params.language === 'uz') {
      return `COMBO.UZ | Ariza #${params.bookingId}\nMutaxassis tashrif vaqti o'zgartirildi.\nAvvalgi: ${oldD}, ${oldS}\nYangi: ${newD}, ${newS}\nAgar yangi vaqt mos kelmasa, quyidagi tugmani bosing yoki shu chatga yozing.`;
    }
    return `COMBO.UZ | Заявка #${params.bookingId}\nВремя выезда специалиста изменено.\nБыло: ${oldD}, ${oldS}\nСтало: ${newD}, ${newS}\nЕсли новое время не подходит, нажмите кнопку ниже или ответьте в этот чат.`;
  }

  if (statusChanged) {
    const label = STATUS_LABELS[params.newStatus][params.language];
    if (params.language === 'uz') {
      return `COMBO.UZ | Ariza #${params.bookingId}\nBuyurtma holati yangilandi: ${label}\nTashrif sanasi: ${formatDateDots(params.newDate)}, ${params.newSlot.replace('-', '–')}`;
    }
    return `COMBO.UZ | Заявка #${params.bookingId}\nСтатус заказа обновлен: ${label}\nДата выезда: ${formatDateDots(params.newDate)}, ${params.newSlot.replace('-', '–')}`;
  }

  if (params.language === 'uz') {
    return `COMBO.UZ | Ariza #${params.bookingId}\nBuyurtma ma'lumotlari yangilandi.\nSana: ${formatDateDots(params.newDate)}, ${params.newSlot.replace('-', '–')}\nManzil: ${params.address}`;
  }
  return `COMBO.UZ | Заявка #${params.bookingId}\nДанные заявки обновлены.\nДата: ${formatDateDots(params.newDate)}, ${params.newSlot.replace('-', '–')}\nАдрес: ${params.address}`;
}

export function BookingDrawer({
  bookingId,
  onClose,
  onSaved,
}: {
  bookingId: number | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { user } = useAdminSession();
  const canEditBooking = user ? canManageBookings(user.role) : false;
  const canEditFinance = user ? canAccessFinance(user.role) : false;
  const [detail, setDetail] = useState<AdminBookingDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sendingMsg, setSendingMsg] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Booking editable fields
  const [visitDate, setVisitDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('09:00-11:00');
  const [status, setStatus] = useState<BookingStatus>('NEW');
  const [district, setDistrict] = useState<string>('Chilonzor');
  const [address, setAddress] = useState('');
  const [productInterest, setProductInterest] = useState<ProductInterest>('combo');
  const [specialistId, setSpecialistId] = useState<number | ''>('');
  const [specialistsList, setSpecialistsList] = useState<Array<{ id: number; fullName: string }>>([]);
  const [mountType, setMountType] = useState<MountType | ''>('');
  const [adminNote, setAdminNote] = useState('');
  const [notifyOnSave, setNotifyOnSave] = useState(true);

  // Accounting editable fields
  const [windowsCount, setWindowsCount] = useState(0);
  const [totalAreaSqm, setTotalAreaSqm] = useState('0');
  const [fabricCode, setFabricCode] = useState('');
  const [totalAmountUzs, setTotalAmountUzs] = useState(0);
  const [prepaymentUzs, setPrepaymentUzs] = useState(0);
  const [materialCostUzs, setMaterialCostUzs] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('unpaid');

  // Direct message
  const [customMsg, setCustomMsg] = useState('');

  async function loadDetail(id: number) {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/bookings/${id}`);
      if (!res.ok) return;
      const data = (await res.json()) as AdminBookingDetail;
      setDetail(data);
      setVisitDate(data.booking.visitDate);
      setTimeSlot(data.booking.timeSlot);
      setStatus(data.booking.status);
      setDistrict(data.booking.district);
      setAddress(data.booking.address);
      setProductInterest(data.booking.productInterest);
      setSpecialistId(data.booking.specialistId ?? '');
      setMountType(data.booking.mountType || '');
      setAdminNote(data.booking.adminNote || '');

      const acc = data.accounting;
      setWindowsCount(acc?.windowsCount ?? 0);
      setTotalAreaSqm(acc?.totalAreaSqm ?? '0');
      setFabricCode(acc?.fabricCode ?? '');
      setTotalAmountUzs(Number(acc?.totalAmountUzs ?? 0));
      setPrepaymentUzs(Number(acc?.prepaymentUzs ?? 0));
      setMaterialCostUzs(Number(acc?.materialCostUzs ?? 0));
      setPaymentMethod(acc?.paymentMethod ?? 'cash');
      setPaymentStatus(acc?.paymentStatus ?? 'unpaid');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetch('/api/admin/specialists')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { items?: Array<{ id: number; fullName: string }> } | null) => {
        if (d?.items) setSpecialistsList(d.items);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (bookingId) {
      loadDetail(bookingId);
    } else {
      setDetail(null);
    }
  }, [bookingId]);

  if (!bookingId) return null;

  const balanceRemaining = Math.max(0, totalAmountUzs - prepaymentUzs);
  const netMargin = totalAmountUzs - materialCostUzs;

  const previewText = detail
    ? buildPreviewMessage({
        bookingId: detail.booking.id,
        language: detail.client.language,
        prevDate: detail.booking.visitDate,
        prevSlot: detail.booking.timeSlot,
        prevStatus: detail.booking.status,
        newDate: visitDate,
        newSlot: timeSlot,
        newStatus: status,
        address,
      })
    : '';

  async function handleSaveAll() {
    if (!detail || !canEditBooking) return;
    setSaving(true);
    setFeedback(null);
    try {
      const bookingPromise = fetch(`/api/admin/bookings/${detail.booking.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitDate,
          timeSlot,
          status,
          district,
          address,
          productInterest,
          specialistId: specialistId ? Number(specialistId) : null,
          mountType: mountType || null,
          adminNote: adminNote || null,
          notifyClient: notifyOnSave,
        }),
      });

      const accountingPromise = canEditFinance
        ? fetch(`/api/admin/bookings/${detail.booking.id}/accounting`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              windowsCount: Number(windowsCount) || 0,
              totalAreaSqm: Number(totalAreaSqm) || 0,
              fabricCode: fabricCode || null,
              totalAmountUzs: Number(totalAmountUzs) || 0,
              prepaymentUzs: Number(prepaymentUzs) || 0,
              materialCostUzs: Number(materialCostUzs) || 0,
              paymentMethod,
              paymentStatus,
            }),
          })
        : Promise.resolve(null);

      const [bRes, aRes] = await Promise.all([bookingPromise, accountingPromise]);

      if (!bRes.ok || (aRes && !aRes.ok)) {
        setFeedback('Не удалось сохранить изменения');
        return;
      }

      setFeedback('Изменения сохранены');
      await loadDetail(detail.booking.id);
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  async function handleSendCustomMessage() {
    if (!detail || !customMsg.trim()) return;
    setSendingMsg(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: detail.booking.id,
          message: customMsg.trim(),
        }),
      });
      if (res.ok) {
        setCustomMsg('');
        setFeedback('Сообщение обработано и записано в журнал');
        await loadDetail(detail.booking.id);
      }
    } finally {
      setSendingMsg(false);
    }
  }

  return (
    <div className="animate-backdrop-in fixed inset-0 z-50 flex justify-end bg-[#0B0E14]/35 backdrop-blur-[2px]">
      <div className="animate-drawer-in w-full max-w-[480px] h-full bg-[#FFFFFF] border-l border-[#D1DBE5] flex flex-col">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-[#D1DBE5] flex items-center justify-between bg-[#F4F7FA]">
          <div>
            <div className="font-mono-tabular text-[12px] text-[#475569]">
              ЗАЯВКА #{bookingId}
              {detail ? ` · ${detail.client.language.toUpperCase()}` : ''}
            </div>
            <h2 className="text-[16px] font-semibold text-[#0B0E14]">
              {detail ? detail.client.fullName : 'Загрузка...'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center border border-[#D1DBE5] bg-[#FFFFFF] rounded-[2px] hover:border-[#0B0E14] cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {loading && !detail ? (
            <div className="text-[13px] text-[#475569]">Загрузка карточки...</div>
          ) : detail ? (
            <>
              {/* Client Contact & Telegram Status */}
              <div className="p-3.5 bg-[#F4F7FA] border border-[#D1DBE5] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={`tel:${detail.client.phone}`}
                    className="inline-flex items-center gap-1.5 font-mono-tabular text-[13px] font-medium text-[#0B0E14] hover:text-[#0B6E99]"
                  >
                    <Phone className="w-3.5 h-3.5" strokeWidth={1.5} />
                    {formatPhoneDisplay(detail.client.phone)}
                  </a>
                  {detail.client.telegramId ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium border border-[#1F6E43] text-[#1F6E43] bg-[#FFFFFF] rounded-[2px]">
                      <Check className="w-3 h-3" strokeWidth={1.5} />
                      Telegram привязан
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium border border-[#B4690E] text-[#B4690E] bg-[#FFFFFF] rounded-[2px]">
                      <AlertTriangle className="w-3 h-3" strokeWidth={1.5} />
                      Нет Telegram — позвоните клиенту
                    </span>
                  )}
                </div>
                {detail.booking.clientNote && (
                  <div className="text-[12px] text-[#475569] border-t border-[#D1DBE5] pt-2">
                    Комментарий клиента: {detail.booking.clientNote}
                  </div>
                )}
              </div>

              {feedback && (
                <div className="p-2.5 border border-[#1F6E43] text-[#1F6E43] bg-[#FFFFFF] text-[12px] rounded-[2px]">
                  {feedback}
                </div>
              )}

              {/* Section 1: Visit Schedule & Status */}
              <section className="space-y-3">
                <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#475569]">
                  01 / График выезда и статус
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#475569] mb-1">Дата выезда</label>
                    <input
                      type="date"
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px] focus:outline-none focus:border-[#0B0E14]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#475569] mb-1">Слот времени</label>
                    <select
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                      className="w-full h-9 px-2 border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px] bg-[#FFFFFF] focus:outline-none focus:border-[#0B0E14]"
                    >
                      {TIME_SLOTS.map((s) => (
                        <option key={s} value={s}>
                          {s.replace('-', '–')}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#475569] mb-1">Статус заявки</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as BookingStatus)}
                      className="w-full h-9 px-2 border border-[#D1DBE5] rounded-[2px] text-[13px] bg-[#FFFFFF] focus:outline-none focus:border-[#0B0E14]"
                    >
                      {BOOKING_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {STATUS_LABELS[st].ru}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#475569] mb-1">Район</label>
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full h-9 px-2 border border-[#D1DBE5] rounded-[2px] text-[13px] bg-[#FFFFFF] focus:outline-none focus:border-[#0B0E14]"
                    >
                      {TASHKENT_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {DISTRICT_LABELS[d].ru}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">Адрес</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] text-[13px] focus:outline-none focus:border-[#0B0E14]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#475569] mb-1">Система</label>
                    <select
                      value={productInterest}
                      onChange={(e) => setProductInterest(e.target.value as ProductInterest)}
                      className="w-full h-9 px-2 border border-[#D1DBE5] rounded-[2px] text-[13px] bg-[#FFFFFF] focus:outline-none focus:border-[#0B0E14]"
                    >
                      {PRODUCT_INTERESTS.map((p) => (
                        <option key={p} value={p}>
                          {PRODUCT_LABELS[p].ru}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#475569] mb-1">Способ монтажа</label>
                    <select
                      value={mountType}
                      onChange={(e) => setMountType(e.target.value as MountType | '')}
                      className="w-full h-9 px-2 border border-[#D1DBE5] rounded-[2px] text-[13px] bg-[#FFFFFF] focus:outline-none focus:border-[#0B0E14]"
                    >
                      <option value="">Не выбран</option>
                      {MOUNT_TYPES.map((m) => (
                        <option key={m} value={m}>
                          {MOUNT_LABELS[m].ru}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">
                    Назначенный специалист
                  </label>
                  <select
                    value={specialistId}
                    onChange={(e) =>
                      setSpecialistId(e.target.value ? Number(e.target.value) : '')
                    }
                    className="w-full h-9 px-2 border border-[#D1DBE5] rounded-[2px] text-[13px] bg-[#FFFFFF] focus:outline-none focus:border-[#0B0E14]"
                  >
                    <option value="">Любой свободный специалист</option>
                    {specialistsList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">
                    Служебная заметка мастера
                  </label>
                  <textarea
                    rows={2}
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    className="w-full p-2.5 border border-[#D1DBE5] rounded-[2px] text-[13px] focus:outline-none focus:border-[#0B0E14]"
                  />
                </div>
              </section>

              {/* Section 2: Measurement & Financials */}
              {canEditFinance ? (
              <section className="space-y-3 pt-4 border-t border-[#D1DBE5]">
                <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#475569]">
                  02 / Итоги замера и финансы (UZS)
                </h3>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-[#475569] mb-1">Окон / створок</label>
                    <input
                      type="number"
                      min={0}
                      value={windowsCount}
                      onChange={(e) => setWindowsCount(Number(e.target.value))}
                      className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#475569] mb-1">Площадь (м²)</label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      value={totalAreaSqm}
                      onChange={(e) => setTotalAreaSqm(e.target.value)}
                      className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#475569] mb-1">Код ткани</label>
                    <input
                      type="text"
                      value={fabricCode}
                      onChange={(e) => setFabricCode(e.target.value)}
                      placeholder="CMB-108"
                      className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-[#475569] mb-1">Сумма заказа</label>
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      value={totalAmountUzs}
                      onChange={(e) => setTotalAmountUzs(Number(e.target.value))}
                      className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#475569] mb-1">Предоплата</label>
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      value={prepaymentUzs}
                      onChange={(e) => setPrepaymentUzs(Number(e.target.value))}
                      className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#475569] mb-1">Себестоимость</label>
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      value={materialCostUzs}
                      onChange={(e) => setMaterialCostUzs(Number(e.target.value))}
                      className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#475569] mb-1">Способ оплаты</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                      className="w-full h-9 px-2 border border-[#D1DBE5] rounded-[2px] text-[13px] bg-[#FFFFFF]"
                    >
                      {PAYMENT_METHODS.map((pm) => (
                        <option key={pm} value={pm}>
                          {PAYMENT_METHOD_LABELS[pm].ru}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#475569] mb-1">Статус оплаты</label>
                    <select
                      value={paymentStatus}
                      onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                      className="w-full h-9 px-2 border border-[#D1DBE5] rounded-[2px] text-[13px] bg-[#FFFFFF]"
                    >
                      {PAYMENT_STATUSES.map((ps) => (
                        <option key={ps} value={ps}>
                          {PAYMENT_STATUS_LABELS[ps].ru}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 border border-[#D1DBE5] bg-[#F4F7FA]">
                  <div className="p-2.5 border-r border-[#D1DBE5]">
                    <div className="text-[11px] text-[#475569]">Остаток к доплате</div>
                    <div className="font-mono-tabular text-[13px] font-semibold text-[#0B0E14] mt-0.5">
                      {formatUzs(balanceRemaining)}
                    </div>
                  </div>
                  <div className="p-2.5">
                    <div className="text-[11px] text-[#475569]">Чистая маржа</div>
                    <div
                      className={`font-mono-tabular text-[13px] font-semibold mt-0.5 ${
                        netMargin >= 0 ? 'text-[#1F6E43]' : 'text-[#B42318]'
                      }`}
                    >
                      {formatUzs(netMargin)}
                    </div>
                  </div>
                </div>
              </section>
              ) : (
                <section className="pt-4 border-t border-[#D1DBE5]">
                  <div className="p-3 bg-[#F4F7FA] border border-[#D1DBE5] text-[12px] text-[#475569]">
                    02 / Финансовый учёт и расчёт маржи доступны только для роли «Владелец».
                  </div>
                </section>
              )}

              {/* Section 3: Telegram Notification Preview */}
              {canEditBooking && (
              <section className="space-y-3 pt-4 border-t border-[#D1DBE5]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifyOnSave}
                    onChange={(e) => setNotifyOnSave(e.target.checked)}
                    className="w-4 h-4 accent-[#0B0E14]"
                  />
                  <span className="text-[13px] font-medium text-[#0B0E14]">
                    Уведомить клиента в Telegram при сохранении (язык:{' '}
                    {detail.client.language.toUpperCase()})
                  </span>
                </label>

                {notifyOnSave && (
                  <pre className="p-3 bg-[#EBF1F6] border border-[#D1DBE5] text-[12px] text-[#0B0E14] whitespace-pre-wrap font-sans leading-relaxed">
                    {previewText}
                  </pre>
                )}

                {/* Direct custom message */}
                <div className="pt-2 space-y-2">
                  <label className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.05em] text-[#475569]">
                    <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Быстрое сообщение клиенту
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customMsg}
                      onChange={(e) => setCustomMsg(e.target.value)}
                      placeholder="Мастер будет через 20 минут..."
                      className="flex-1 h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] text-[13px]"
                    />
                    <button
                      type="button"
                      onClick={handleSendCustomMessage}
                      disabled={sendingMsg || !customMsg.trim()}
                      className="h-9 px-3 border border-[#0B0E14] bg-[#FFFFFF] text-[#0B0E14] text-[12px] font-medium rounded-[2px] hover:bg-[#0B0E14] hover:text-[#FFFFFF] inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Отправить
                    </button>
                  </div>
                </div>
              </section>
              )}

              {/* Section 4: Notification History */}
              <section className="space-y-2 pt-4 border-t border-[#D1DBE5]">
                <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#475569]">
                  03 / История оповещений ({detail.logs?.length ?? 0})
                </h3>
                {detail.logs && detail.logs.length > 0 ? (
                  <div className="border border-[#D1DBE5] divide-y divide-[#D1DBE5]">
                    {detail.logs.map((log) => (
                      <div key={log.id} className="p-2.5 text-[12px]">
                        <div className="flex items-center justify-between font-mono-tabular text-[11px]">
                          <span className="text-[#475569]">
                            {log.channel} · {log.eventType}
                          </span>
                          <span
                            className={
                              log.deliveryStatus === 'SENT'
                                ? 'text-[#1F6E43]'
                                : log.deliveryStatus === 'SKIPPED_NO_TG'
                                  ? 'text-[#B4690E]'
                                  : 'text-[#B42318]'
                            }
                          >
                            {log.deliveryStatus}
                          </span>
                        </div>
                        <div className="text-[#0B0E14] mt-1 whitespace-pre-wrap">
                          {log.payloadText.replace(/<[^>]+>/g, '')}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-[12px] text-[#475569]">Оповещений пока не было.</div>
                )}
              </section>
            </>
          ) : null}
        </div>

        {/* Footer Save Action */}
        <div className="px-5 py-3.5 border-t border-[#D1DBE5] bg-[#F4F7FA] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 border border-[#D1DBE5] bg-[#FFFFFF] text-[13px] font-medium rounded-[2px] hover:border-[#0B0E14] cursor-pointer"
          >
            Закрыть
          </button>
          {canEditBooking ? (
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving || !detail}
              className="h-9 px-5 bg-[#0B6E99] text-[#FFFFFF] text-[13px] font-medium rounded-[2px] hover:bg-[#0B0E14] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Сохранение...' : 'Сохранить изменения'}
            </button>
          ) : (
            <span className="text-[12px] font-medium text-[#475569] px-2">
              Только просмотр
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
