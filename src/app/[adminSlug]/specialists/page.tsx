'use client';

import { Plus, UserCheck, X } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { AdminShell, useAdminSession } from '@/components/admin/AdminShell';
import { canManageSpecialists } from '@/lib/rbac';

interface SpecialistRow {
  id: number;
  fullName: string;
  roleTitleRu: string;
  roleTitleUz: string;
  specialty: string;
  districts: string;
  experienceYears: number;
  phone: string | null;
  bioRu: string | null;
  bioUz: string | null;
  isActive: boolean;
  bookingsCount: number;
}

function SpecialistsContent() {
  const { user } = useAdminSession();
  const canEdit = user ? canManageSpecialists(user.role) : false;
  const [items, setItems] = useState<SpecialistRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    roleTitleRu: '',
    roleTitleUz: '',
    specialty: 'all',
    districts: 'ALL',
    experienceYears: 3,
    phone: '+998',
    bioRu: '',
    bioUz: '',
  });
  const [saving, setSaving] = useState(false);

  const loadSpecialists = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/specialists');
      if (res.ok) {
        const data = (await res.json()) as { items: SpecialistRow[] };
        setItems(data.items);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSpecialists();
  }, [loadSpecialists]);

  async function toggleActive(item: SpecialistRow) {
    await fetch(`/api/admin/specialists/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    await loadSpecialists();
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/specialists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setShowModal(false);
        setForm({
          fullName: '',
          roleTitleRu: '',
          roleTitleUz: '',
          specialty: 'all',
          districts: 'ALL',
          experienceYears: 3,
          phone: '+998',
          bioRu: '',
          bioUz: '',
        });
        await loadSpecialists();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="px-6 py-4 bg-[#FFFFFF] border-b border-[#D1DBE5] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[#475569]">
            05 / КОМАНДА ЗАМЕРЩИКОВ И МАСТЕРОВ
          </div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em]">
            Специалисты ({items.length})
          </h1>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="h-9 px-4 bg-[#0B6E99] text-[#FFFFFF] text-[13px] font-medium rounded-[2px] hover:bg-[#0B0E14] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            Добавить специалиста
          </button>
        )}
      </div>

      <div className="p-6">
        {loading && items.length === 0 ? (
          <div className="p-6 bg-[#FFFFFF] border border-[#D1DBE5] text-[13px] text-[#475569]">
            Загрузка специалистов...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {items.map((spec) => (
              <div
                key={spec.id}
                className="bg-[#FFFFFF] border border-[#D1DBE5] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-[#0B6E99]" strokeWidth={1.5} />
                      <h2 className="text-[16px] font-semibold text-[#0B0E14]">
                        {spec.fullName}
                      </h2>
                    </div>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => canEdit && toggleActive(spec)}
                      className={`px-2 py-0.5 font-mono-tabular text-[11px] border rounded-[2px] ${
                        canEdit ? 'cursor-pointer' : 'cursor-default opacity-80'
                      } ${
                        spec.isActive
                          ? 'bg-[#0B0E14] text-[#FFFFFF] border-[#0B0E14]'
                          : 'bg-[#EBF1F6] text-[#475569] border-[#D1DBE5]'
                      }`}
                    >
                      {spec.isActive ? 'АКТИВЕН' : 'СКРЫТ'}
                    </button>
                  </div>

                  <div className="text-[13px] font-medium text-[#475569]">
                    {spec.roleTitleRu} / {spec.roleTitleUz}
                  </div>

                  {spec.bioRu && (
                    <p className="text-[13px] text-[#475569] leading-relaxed">{spec.bioRu}</p>
                  )}

                  <div className="grid grid-cols-2 border border-[#D1DBE5] bg-[#F4F7FA] text-[12px]">
                    <div className="p-2 border-r border-[#D1DBE5]">
                      <div className="text-[#475569] text-[11px]">Опыт</div>
                      <div className="font-mono-tabular font-semibold">
                        {spec.experienceYears} лет
                      </div>
                    </div>
                    <div className="p-2">
                      <div className="text-[#475569] text-[11px]">Назначено заявок</div>
                      <div className="font-mono-tabular font-semibold">{spec.bookingsCount}</div>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#D1DBE5] flex items-center justify-between text-[12px] text-[#475569]">
                  <span className="truncate">Районы: {spec.districts}</span>
                  {spec.phone && <span className="font-mono-tabular">{spec.phone}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0E14]/40 p-4">
          <div className="w-full max-w-[480px] bg-[#FFFFFF] border border-[#D1DBE5]">
            <div className="px-5 py-3.5 border-b border-[#D1DBE5] flex items-center justify-between bg-[#F4F7FA]">
              <h2 className="text-[15px] font-semibold">Новый специалист</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 hover:text-[#0B6E99] cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-3">
              <div>
                <label className="block text-[11px] text-[#475569] mb-1">Имя и фамилия</label>
                <input
                  required
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Азизбек Турсунов"
                  className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] text-[13px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">Должность (RU)</label>
                  <input
                    required
                    type="text"
                    value={form.roleTitleRu}
                    onChange={(e) => setForm({ ...form, roleTitleRu: e.target.value })}
                    placeholder="Инженер-замерщик"
                    className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">Должность (UZ)</label>
                  <input
                    required
                    type="text"
                    value={form.roleTitleUz}
                    onChange={(e) => setForm({ ...form, roleTitleUz: e.target.value })}
                    placeholder="Muhandis-o'lchovchi"
                    className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] text-[13px]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">Опыт (лет)</label>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={form.experienceYears}
                    onChange={(e) => setForm({ ...form, experienceYears: Number(e.target.value) })}
                    className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#475569] mb-1">Телефон</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full h-9 px-2.5 border border-[#D1DBE5] rounded-[2px] font-mono-tabular text-[13px]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-[#475569] mb-1">Описание (RU)</label>
                <textarea
                  rows={2}
                  value={form.bioRu}
                  onChange={(e) => setForm({ ...form, bioRu: e.target.value })}
                  className="w-full p-2.5 border border-[#D1DBE5] rounded-[2px] text-[13px]"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="h-9 px-4 border border-[#D1DBE5] text-[13px] rounded-[2px] cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-5 bg-[#0B0E14] text-[#FFFFFF] text-[13px] font-medium rounded-[2px] hover:bg-[#0B6E99] cursor-pointer"
                >
                  {saving ? 'Сохранение...' : 'Добавить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default function AdminSpecialistsPage() {
  const params = useParams<{ adminSlug: string }>();
  return (
    <AdminShell adminSlug={params.adminSlug}>
      <SpecialistsContent />
    </AdminShell>
  );
}
