'use client';

import { Check, KeyRound, Plus, Shield, UserCheck, UserX, X } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { AdminShell, useAdminSession } from '@/components/admin/AdminShell';
import { ADMIN_ROLES, type AdminRole } from '@/db/schema';
import { canManageUsers, ROLE_META } from '@/lib/rbac';

interface AdminUserRow {
  id: string;
  login: string;
  role: AdminRole;
  isActive: boolean;
  createdAt: string;
}

function UsersContent() {
  const { user, loading: sessionLoading } = useAdminSession();
  const [items, setItems] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [passwordModalUser, setPasswordModalUser] = useState<AdminUserRow | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [createForm, setCreateForm] = useState<{
    login: string;
    password: string;
    role: AdminRole;
  }>({
    login: '',
    password: '',
    role: 'manager',
  });
  const [saving, setSaving] = useState(false);

  const hasAccess = user ? canManageUsers(user.role) : false;

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/users');
      if (res.ok) {
        const data = (await res.json()) as { items: AdminUserRow[] };
        setItems(data.items);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!sessionLoading && hasAccess) {
      loadUsers();
    } else if (!sessionLoading) {
      setLoading(false);
    }
  }, [sessionLoading, hasAccess, loadUsers]);

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  }

  async function handleRoleChange(target: AdminUserRow, role: AdminRole) {
    setErrorMsg(null);
    const res = await fetch(`/api/admin/users/${target.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setErrorMsg(data.error || 'Не удалось сменить роль');
      return;
    }
    await loadUsers();
    notify(`Для «${target.login}» назначена роль «${ROLE_META[role].label}»`);
  }

  async function handleToggleActive(target: AdminUserRow) {
    setErrorMsg(null);
    const res = await fetch(`/api/admin/users/${target.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !target.isActive }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setErrorMsg(data.error || 'Не удалось изменить статус');
      return;
    }
    await loadUsers();
    notify(
      !target.isActive
        ? `Доступ для «${target.login}» включён`
        : `Доступ для «${target.login}» отключён`
    );
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(createForm),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || 'Ошибка создания пользователя');
        return;
      }
      setShowCreate(false);
      setCreateForm({ login: '', password: '', role: 'manager' });
      await loadUsers();
      notify('Новый пользователь добавлен');
    } finally {
      setSaving(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!passwordModalUser) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/users/${passwordModalUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || 'Не удалось обновить пароль');
        return;
      }
      const login = passwordModalUser.login;
      setPasswordModalUser(null);
      setNewPassword('');
      notify(`Пароль для «${login}» обновлён`);
    } finally {
      setSaving(false);
    }
  }

  if (sessionLoading) {
    return (
      <div className="p-6 text-[13px] text-[#475569]">Проверка прав доступа...</div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="p-6">
        <div className="p-6 bg-[#FFFFFF] border border-[#D1DBE5] max-w-xl">
          <div className="font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[#B42318]">
            403 / ДОСТУП ОГРАНИЧЕН
          </div>
          <h1 className="text-[18px] font-semibold mt-1">
            Управление ролями доступно только владельцу
          </h1>
          <p className="text-[13px] text-[#475569] mt-2">
            Ваша текущая роль не позволяет просматривать и изменять учётные записи пользователей.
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
            07 / МАТРИЦА ДОСТУПОВ И УЧЁТНЫЕ ЗАПИСИ
          </div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em]">
            Роли и доступы ({items.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            setShowCreate(true);
          }}
          className="h-9 px-4 bg-[#0B6E99] text-[#FFFFFF] text-[13px] font-medium rounded-[2px] hover:bg-[#0B0E14] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} />
          Добавить пользователя
        </button>
      </div>

      <div className="p-6 space-y-6">
        {errorMsg && (
          <div className="p-3 bg-[#FEF2F2] border border-[#DC2626] text-[#B91C1C] text-[13px]">
            {errorMsg}
          </div>
        )}
        {toast && (
          <div className="p-3 bg-[#F0FDF4] border border-[#16A34A] text-[#15803D] text-[13px] flex items-center gap-2">
            <Check className="w-4 h-4" strokeWidth={1.75} />
            {toast}
          </div>
        )}

        {/* 3-Role Permission Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['client', 'manager', 'owner'] as const).map((r) => {
            const meta = ROLE_META[r];
            return (
              <div key={r} className="bg-[#FFFFFF] border border-[#D1DBE5] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0B0E14]">
                    <Shield className="w-4 h-4 text-[#0B6E99]" strokeWidth={1.5} />
                    {meta.label}
                  </div>
                  <span className={`px-2 py-0.5 text-[11px] font-medium rounded-[2px] ${meta.badgeClass}`}>
                    {meta.shortScope}
                  </span>
                </div>
                <p className="text-[12px] text-[#475569] leading-relaxed">
                  {meta.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Users table */}
        <div className="bg-[#FFFFFF] border border-[#D1DBE5] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F4F7FA] border-b border-[#D1DBE5] text-[11px] uppercase tracking-[0.05em] text-[#475569]">
                <th className="py-3 px-4 font-semibold">Логин</th>
                <th className="py-3 px-4 font-semibold">Роль и права</th>
                <th className="py-3 px-4 font-semibold">Статус</th>
                <th className="py-3 px-4 font-semibold text-right">Действия</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-6 px-4 text-[13px] text-[#475569]">
                    Загрузка пользователей...
                  </td>
                </tr>
              ) : (
                items.map((acc) => {
                  const meta = ROLE_META[acc.role];
                  const isSelf = user?.id === acc.id;
                  return (
                    <tr key={acc.id} className="border-b border-[#D1DBE5] last:border-b-0">
                      <td className="py-3.5 px-4">
                        <div className="font-mono-tabular text-[13px] font-semibold text-[#0B0E14]">
                          {acc.login}
                          {isSelf && (
                            <span className="ml-2 text-[11px] font-sans text-[#0B6E99]">
                              (вы)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={acc.role}
                            onChange={(e) => handleRoleChange(acc, e.target.value as AdminRole)}
                            className="h-8 px-2 border border-[#D1DBE5] bg-[#FFFFFF] rounded-[2px] text-[12px] font-medium"
                          >
                            {ADMIN_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {ROLE_META[r].label} ({ROLE_META[r].shortScope})
                              </option>
                            ))}
                          </select>
                          <span className={`px-2 py-0.5 text-[11px] rounded-[2px] ${meta.badgeClass}`}>
                            {meta.shortScope}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded-[2px] ${
                            acc.isActive
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : 'bg-[#FEE2E2] text-[#B91C1C]'
                          }`}
                        >
                          {acc.isActive ? 'Активен' : 'Отключён'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setNewPassword('');
                              setErrorMsg(null);
                              setPasswordModalUser(acc);
                            }}
                            className="h-8 px-2.5 border border-[#D1DBE5] bg-[#FFFFFF] text-[12px] rounded-[2px] hover:border-[#0B0E14] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <KeyRound className="w-3.5 h-3.5" strokeWidth={1.5} />
                            Пароль
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(acc)}
                            className="h-8 px-2.5 border border-[#D1DBE5] bg-[#FFFFFF] text-[12px] rounded-[2px] hover:border-[#0B0E14] inline-flex items-center gap-1 cursor-pointer"
                          >
                            {acc.isActive ? (
                              <>
                                <UserX className="w-3.5 h-3.5 text-[#B42318]" strokeWidth={1.5} />
                                Отключить
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3.5 h-3.5 text-[#15803D]" strokeWidth={1.5} />
                                Включить
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create User Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#FFFFFF] border border-[#0B0E14]">
            <div className="px-5 py-3.5 border-b border-[#D1DBE5] bg-[#F4F7FA] flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">Новый пользователь</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="p-1 border border-[#D1DBE5] bg-[#FFFFFF] rounded-[2px] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="p-5 space-y-3.5">
              <div>
                <label className="block text-[12px] text-[#475569] mb-1">Логин</label>
                <input
                  type="text"
                  required
                  value={createForm.login}
                  onChange={(e) => setCreateForm({ ...createForm, login: e.target.value })}
                  placeholder="например: manager2"
                  className="w-full h-9 px-3 border border-[#D1DBE5] rounded-[2px] text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#475569] mb-1">Пароль</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  placeholder="Минимум 6 символов"
                  className="w-full h-9 px-3 border border-[#D1DBE5] rounded-[2px] text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#475569] mb-1">Роль</label>
                <select
                  value={createForm.role}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, role: e.target.value as AdminRole })
                  }
                  className="w-full h-9 px-3 border border-[#D1DBE5] bg-[#FFFFFF] rounded-[2px] text-[13px]"
                >
                  {ADMIN_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_META[r].label} — {ROLE_META[r].shortScope}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="h-9 px-4 border border-[#D1DBE5] text-[13px] rounded-[2px] cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-5 bg-[#0B6E99] text-[#FFFFFF] text-[13px] font-medium rounded-[2px] hover:bg-[#0B0E14] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Создание...' : 'Создать'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {passwordModalUser && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#FFFFFF] border border-[#0B0E14]">
            <div className="px-5 py-3.5 border-b border-[#D1DBE5] bg-[#F4F7FA] flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">
                Новый пароль: {passwordModalUser.login}
              </h2>
              <button
                type="button"
                onClick={() => setPasswordModalUser(null)}
                className="p-1 border border-[#D1DBE5] bg-[#FFFFFF] rounded-[2px] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="p-5 space-y-3.5">
              <div>
                <label className="block text-[12px] text-[#475569] mb-1">Новый пароль</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Минимум 6 символов"
                  className="w-full h-9 px-3 border border-[#D1DBE5] rounded-[2px] text-[13px]"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalUser(null)}
                  className="h-9 px-4 border border-[#D1DBE5] text-[13px] rounded-[2px] cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-5 bg-[#0B6E99] text-[#FFFFFF] text-[13px] font-medium rounded-[2px] hover:bg-[#0B0E14] disabled:opacity-50 cursor-pointer"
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

export default function AdminUsersPage() {
  const params = useParams<{ adminSlug: string }>();
  return (
    <AdminShell adminSlug={params.adminSlug}>
      <UsersContent />
    </AdminShell>
  );
}
