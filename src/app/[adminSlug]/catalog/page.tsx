'use client';

import { Check, ExternalLink, Eye, EyeOff, Pencil, Plus, SunDim, X } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { AdminShell, useAdminSession } from '@/components/admin/AdminShell';
import type { CatalogSystemDTO } from '@/lib/catalog';
import { formatUzs } from '@/lib/constants';
import { canManageCatalog } from '@/lib/rbac';

interface CatalogFormState {
  dbId: number | null;
  slug: string;
  displayIndex: string;
  sortOrder: number;
  titleRu: string;
  titleUz: string;
  subtitleRu: string;
  subtitleUz: string;
  lightTransmission: string;
  widthRange: string;
  pricePerSqmUzs: number;
  priceLabelRu: string;
  priceLabelUz: string;
  warrantyMonths: number;
  imageUrl: string;
  specsRuText: string;
  specsUzText: string;
  isActive: boolean;
}

const IMAGE_PRESETS = [
  { label: 'Комбо (День-Ночь)', value: '/images/system-combo.jpg' },
  { label: 'Тюлевые жалюзи', value: '/images/system-tulle.jpg' },
  { label: 'Ролло', value: '/images/system-roller.jpg' },
  { label: 'Плиссе', value: '/images/system-plisse.jpg' },
  { label: 'Дабл (Double)', value: '/images/system-double.jpg' },
  { label: 'Фотошторы', value: '/images/system-photoprint.jpg' },
  { label: 'Кассетные', value: '/images/system-cassette.jpg' },
  { label: 'Мини-жалюзи', value: '/images/system-mini.jpg' },
  { label: 'Горизонтальные', value: '/images/system-horizontal.jpg' },
  { label: 'Вертикальные', value: '/images/system-vertical.jpg' },
];

function dtoToForm(item: CatalogSystemDTO): CatalogFormState {
  return {
    dbId: item.dbId,
    slug: item.id,
    displayIndex: item.index,
    sortOrder: item.sortOrder,
    titleRu: item.title.ru,
    titleUz: item.title.uz,
    subtitleRu: item.subtitle.ru,
    subtitleUz: item.subtitle.uz,
    lightTransmission: item.lightTransmission,
    widthRange: item.widthRange,
    pricePerSqmUzs: item.pricePerSqmUzs,
    priceLabelRu: item.priceLabel?.ru ?? '',
    priceLabelUz: item.priceLabel?.uz ?? '',
    warrantyMonths: item.warrantyMonths,
    imageUrl: item.image,
    specsRuText: item.specs.ru.join('\n'),
    specsUzText: item.specs.uz.join('\n'),
    isActive: item.isActive,
  };
}

function emptyCreateForm(nextNumber: number): CatalogFormState {
  const padded = String(nextNumber).padStart(2, '0');
  return {
    dbId: null,
    slug: '',
    displayIndex: padded,
    sortOrder: nextNumber,
    titleRu: '',
    titleUz: '',
    subtitleRu: '',
    subtitleUz: '',
    lightTransmission: '0–80%',
    widthRange: '400 – 2500 mm',
    pricePerSqmUzs: 150000,
    priceLabelRu: '',
    priceLabelUz: '',
    warrantyMonths: 24,
    imageUrl: '/images/system-combo.jpg',
    specsRuText: '',
    specsUzText: '',
    isActive: true,
  };
}

function CatalogContent() {
  const { user } = useAdminSession();
  const canEdit = user ? canManageCatalog(user.role) : false;
  const [items, setItems] = useState<CatalogSystemDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingForm, setEditingForm] = useState<CatalogFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/catalog');
      if (res.ok) {
        const data = (await res.json()) as { items: CatalogSystemDTO[] };
        setItems(data.items);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  function showSuccessToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  }

  async function toggleActive(item: CatalogSystemDTO) {
    const res = await fetch(`/api/admin/catalog/${item.dbId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    if (res.ok) {
      await loadCatalog();
      showSuccessToast(
        !item.isActive
          ? `«${item.title.ru}» снова отображается на сайте`
          : `«${item.title.ru}» скрыта с сайта`
      );
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editingForm) return;
    setSaving(true);
    setFormError(null);

    const specsRu = editingForm.specsRuText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const specsUz = editingForm.specsUzText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      slug: editingForm.slug,
      displayIndex: editingForm.displayIndex,
      sortOrder: editingForm.sortOrder,
      titleRu: editingForm.titleRu,
      titleUz: editingForm.titleUz,
      subtitleRu: editingForm.subtitleRu,
      subtitleUz: editingForm.subtitleUz,
      lightTransmission: editingForm.lightTransmission,
      widthRange: editingForm.widthRange,
      pricePerSqmUzs: editingForm.pricePerSqmUzs,
      priceLabelRu: editingForm.priceLabelRu.trim() || null,
      priceLabelUz: editingForm.priceLabelUz.trim() || null,
      warrantyMonths: editingForm.warrantyMonths,
      imageUrl: editingForm.imageUrl,
      specsRu,
      specsUz,
      isActive: editingForm.isActive,
    };

    try {
      const isEdit = editingForm.dbId !== null;
      const url = isEdit
        ? `/api/admin/catalog/${editingForm.dbId}`
        : '/api/admin/catalog';
      const res = await fetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setFormError(data.error || 'Не удалось сохранить изменения');
        return;
      }

      setEditingForm(null);
      await loadCatalog();
      showSuccessToast(
        isEdit
          ? `Изменения для «${editingForm.titleRu}» сохранены и обновлены на сайте`
          : `Система «${editingForm.titleRu}» добавлена в каталог`
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="px-6 py-4 bg-[#FFFFFF] border-b border-[#D1DBE5] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[#475569]">
            03 / ХАРАКТЕРИСТИКИ, СВЕТОПРОПУСКАНИЕ И ЦЕНЫ
          </div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em]">
            Каталог систем ({items.length})
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/#systems"
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 px-3.5 border border-[#D1DBE5] bg-[#FFFFFF] text-[#0B0E14] text-[13px] font-medium rounded-[2px] hover:border-[#0B0E14] transition-colors inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
            Открыть каталог на сайте
          </a>
          {canEdit && (
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setEditingForm(emptyCreateForm(items.length + 1));
              }}
              className="h-9 px-4 bg-[#0B6E99] text-[#FFFFFF] text-[13px] font-medium rounded-[2px] hover:bg-[#0B0E14] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              Добавить систему
            </button>
          )}
        </div>
      </div>

      <div className="p-6 space-y-4">
        <div className="px-4 py-3 bg-[#FFFFFF] border border-[#D1DBE5] text-[13px] text-[#475569] flex flex-wrap items-center justify-between gap-2">
          <span>
            Здесь вы управляете характеристиками карточек на главной странице и в онлайн-калькуляторе: светопропусканием, шириной, ценой за м², описаниями и видимостью.
          </span>
          {toast && (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#15803D]">
              <Check className="w-4 h-4" strokeWidth={1.75} />
              {toast}
            </span>
          )}
        </div>

        {loading && items.length === 0 ? (
          <div className="p-6 bg-[#FFFFFF] border border-[#D1DBE5] text-[13px] text-[#475569]">
            Загрузка каталога...
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {items.map((item) => (
              <div
                key={item.dbId}
                className={`bg-[#FFFFFF] border border-[#D1DBE5] flex flex-col justify-between transition-opacity ${
                  item.isActive ? '' : 'opacity-65'
                }`}
              >
                <div>
                  <div className="px-4 py-3 bg-[#F4F7FA] border-b border-[#D1DBE5] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-tabular text-[12px] font-semibold text-[#0B6E99]">
                        SYS // {item.index}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-[#64748B]">
                        #{item.id}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 text-[11px] font-medium rounded-[2px] ${
                          item.isActive
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#E2E8F0] text-[#475569]'
                        }`}
                      >
                        {item.isActive ? 'На сайте' : 'Скрыта'}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 flex gap-4">
                    <div className="w-24 h-24 shrink-0 border border-[#D1DBE5] bg-[#F4F7FA] overflow-hidden">
                      <img
                        src={item.image}
                        alt={item.title.ru}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div>
                        <h3 className="text-[15px] font-semibold text-[#0B0E14] leading-snug">
                          {item.title.ru}
                        </h3>
                        <p className="text-[12px] text-[#475569] line-clamp-2 mt-0.5">
                          {item.subtitle.ru}
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <div className="p-2 bg-[#F4F7FA] border border-[#D1DBE5]">
                          <div className="text-[10px] uppercase tracking-[0.04em] text-[#475569] flex items-center gap-1">
                            <SunDim className="w-3 h-3 text-[#0B6E99]" strokeWidth={1.5} />
                            Свет
                          </div>
                          <div className="font-mono-tabular text-[13px] font-semibold text-[#0B0E14] mt-0.5">
                            {item.lightTransmission}
                          </div>
                        </div>
                        <div className="p-2 bg-[#F4F7FA] border border-[#D1DBE5]">
                          <div className="text-[10px] uppercase tracking-[0.04em] text-[#475569]">
                            Ширина
                          </div>
                          <div className="font-mono-tabular text-[12px] font-semibold text-[#0B0E14] mt-0.5 truncate">
                            {item.widthRange}
                          </div>
                        </div>
                        <div className="p-2 bg-[#F4F7FA] border border-[#D1DBE5]">
                          <div className="text-[10px] uppercase tracking-[0.04em] text-[#475569]">
                            Цена / м²
                          </div>
                          <div className="font-mono-tabular text-[12px] font-semibold text-[#0B6E99] mt-0.5 truncate">
                            {item.priceLabel?.ru ||
                              (item.pricePerSqmUzs > 0
                                ? `от ${formatUzs(item.pricePerSqmUzs)}`
                                : 'По макету')}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {canEdit && (
                  <div className="px-4 py-3 border-t border-[#D1DBE5] bg-[#FFFFFF] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleActive(item)}
                      className="h-8 px-3 border border-[#D1DBE5] text-[12px] font-medium text-[#475569] hover:text-[#0B0E14] hover:border-[#0B0E14] rounded-[2px] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {item.isActive ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" strokeWidth={1.5} />
                          Скрыть с сайта
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                          Показать на сайте
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setFormError(null);
                        setEditingForm(dtoToForm(item));
                      }}
                      className="h-8 px-4 bg-[#0B6E99] text-[#FFFFFF] text-[12px] font-medium rounded-[2px] hover:bg-[#0B0E14] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Изменить параметры
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit / Create Catalog System Modal */}
      {editingForm && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-[#FFFFFF] border border-[#0B0E14] max-h-[92vh] flex flex-col">
            <div className="px-5 py-3.5 border-b border-[#D1DBE5] bg-[#F4F7FA] flex items-center justify-between shrink-0">
              <div>
                <div className="font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[#0B6E99]">
                  {editingForm.dbId ? `SYS // ${editingForm.displayIndex}` : 'НОВАЯ СИСТЕМА'}
                </div>
                <h2 className="text-[16px] font-semibold text-[#0B0E14]">
                  {editingForm.dbId
                    ? `Редактирование: ${editingForm.titleRu}`
                    : 'Добавить систему в каталог'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingForm(null)}
                className="p-1.5 border border-[#D1DBE5] bg-[#FFFFFF] rounded-[2px] hover:border-[#0B0E14] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-4">
              {formError && (
                <div className="p-3 border border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] text-[13px]">
                  {formError}
                </div>
              )}

              {/* Key specs block highlighted */}
              <div className="p-3.5 bg-[#F4F7FA] border border-[#0B6E99]/40 space-y-3">
                <div className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#0B6E99]">
                  Основные характеристики карточки и калькулятора
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#0B0E14] mb-1">
                      Светопропускание
                    </label>
                    <input
                      type="text"
                      required
                      value={editingForm.lightTransmission}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, lightTransmission: e.target.value })
                      }
                      placeholder="Напр: 15–75% или 0–100%"
                      className="w-full h-9 px-2.5 bg-[#FFFFFF] border border-[#D1DBE5] focus:border-[#0B6E99] rounded-[2px] font-mono-tabular text-[13px] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#0B0E14] mb-1">
                      Диапазон ширины
                    </label>
                    <input
                      type="text"
                      required
                      value={editingForm.widthRange}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, widthRange: e.target.value })
                      }
                      placeholder="400 – 2400 mm"
                      className="w-full h-9 px-2.5 bg-[#FFFFFF] border border-[#D1DBE5] focus:border-[#0B6E99] rounded-[2px] font-mono-tabular text-[13px] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#0B0E14] mb-1">
                      Базовая цена за м² (UZS)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      required
                      value={editingForm.pricePerSqmUzs}
                      onChange={(e) =>
                        setEditingForm({
                          ...editingForm,
                          pricePerSqmUzs: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full h-9 px-2.5 bg-[#FFFFFF] border border-[#D1DBE5] focus:border-[#0B6E99] rounded-[2px] font-mono-tabular text-[13px] outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[12px] text-[#475569] mb-1">
                      Подпись цены на сайте (RU)
                    </label>
                    <input
                      type="text"
                      value={editingForm.priceLabelRu}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, priceLabelRu: e.target.value })
                      }
                      placeholder="от 100 000 UZS"
                      className="w-full h-9 px-2.5 bg-[#FFFFFF] border border-[#D1DBE5] rounded-[2px] text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] text-[#475569] mb-1">
                      Подпись цены (UZ)
                    </label>
                    <input
                      type="text"
                      value={editingForm.priceLabelUz}
                      onChange={(e) =>
                        setEditingForm({ ...editingForm, priceLabelUz: e.target.value })
                      }
                      placeholder="100 000 UZS dan"
                      className="w-full h-9 px-2.5 bg-[#FFFFFF] border border-[#D1DBE5] rounded-[2px] text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] text-[#475569] mb-1">
                      Гарантия (мес.)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={editingForm.warrantyMonths}
                      onChange={(e) =>
                        setEditingForm({
                          ...editingForm,
                          warrantyMonths: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full h-9 px-2.5 bg-[#FFFFFF] border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] text-[#475569] mb-1">Название (RU)</label>
                  <input
                    type="text"
                    required
                    value={editingForm.titleRu}
                    onChange={(e) => setEditingForm({ ...editingForm, titleRu: e.target.value })}
                    className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#475569] mb-1">Название (UZ)</label>
                  <input
                    type="text"
                    required
                    value={editingForm.titleUz}
                    onChange={(e) => setEditingForm({ ...editingForm, titleUz: e.target.value })}
                    className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] text-[13px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] text-[#475569] mb-1">Описание (RU)</label>
                  <textarea
                    rows={2}
                    required
                    value={editingForm.subtitleRu}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, subtitleRu: e.target.value })
                    }
                    className="w-full p-2.5 border border-[#D1DBE5] rounded-[2px] text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#475569] mb-1">Описание (UZ)</label>
                  <textarea
                    rows={2}
                    required
                    value={editingForm.subtitleUz}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, subtitleUz: e.target.value })
                    }
                    className="w-full p-2.5 border border-[#D1DBE5] rounded-[2px] text-[13px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] text-[#475569] mb-1">
                    Особенности (RU, каждая с новой строки)
                  </label>
                  <textarea
                    rows={3}
                    value={editingForm.specsRuText}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, specsRuText: e.target.value })
                    }
                    className="w-full p-2.5 border border-[#D1DBE5] rounded-[2px] text-[12px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#475569] mb-1">
                    Особенности (UZ, каждая с новой строки)
                  </label>
                  <textarea
                    rows={3}
                    value={editingForm.specsUzText}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, specsUzText: e.target.value })
                    }
                    className="w-full p-2.5 border border-[#D1DBE5] rounded-[2px] text-[12px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
                {editingForm.dbId === null && (
                  <div>
                    <label className="block text-[12px] text-[#475569] mb-1">
                      Код (латиница)
                    </label>
                    <input
                      type="text"
                      required
                      value={editingForm.slug}
                      onChange={(e) =>
                        setEditingForm({
                          ...editingForm,
                          slug: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''),
                        })
                      }
                      placeholder="bamboo"
                      className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px]"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-[12px] text-[#475569] mb-1">Индекс (SYS)</label>
                  <input
                    type="text"
                    required
                    value={editingForm.displayIndex}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, displayIndex: e.target.value })
                    }
                    className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#475569] mb-1">Порядок показа</label>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={editingForm.sortOrder}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, sortOrder: Number(e.target.value) || 0 })
                    }
                    className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px]"
                  />
                </div>
                <div className={editingForm.dbId === null ? 'col-span-2 sm:col-span-1' : 'col-span-2'}>
                  <label className="block text-[12px] text-[#475569] mb-1">Фото системы</label>
                  <select
                    value={
                      IMAGE_PRESETS.some((p) => p.value === editingForm.imageUrl)
                        ? editingForm.imageUrl
                        : 'custom'
                    }
                    onChange={(e) => {
                      if (e.target.value !== 'custom') {
                        setEditingForm({ ...editingForm, imageUrl: e.target.value });
                      }
                    }}
                    className="w-full h-9 px-2 border border-[#D1DBE5] rounded-[2px] text-[13px] bg-[#FFFFFF]"
                  >
                    {IMAGE_PRESETS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-[13px] text-[#0B0E14] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={editingForm.isActive}
                  onChange={(e) =>
                    setEditingForm({ ...editingForm, isActive: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#0B6E99]"
                />
                Показывать систему на главном сайте
              </label>

              <div className="pt-3 border-t border-[#D1DBE5] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingForm(null)}
                  className="h-9 px-4 border border-[#D1DBE5] bg-[#FFFFFF] text-[13px] font-medium rounded-[2px] hover:border-[#0B0E14] cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-5 bg-[#0B6E99] text-[#FFFFFF] text-[13px] font-medium rounded-[2px] hover:bg-[#0B0E14] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Сохранение...' : 'Сохранить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default function AdminCatalogPage() {
  const params = useParams<{ adminSlug: string }>();
  return (
    <AdminShell adminSlug={params.adminSlug}>
      <CatalogContent />
    </AdminShell>
  );
}
