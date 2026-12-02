'use client';

import { Lock } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';

export default function AdminLoginPage() {
  const params = useParams<{ adminSlug: string }>();
  const router = useRouter();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Ошибка авторизации');
        return;
      }
      router.push(`/${params.adminSlug}`);
      router.refresh();
    } catch {
      setError('Ошибка соединения с сервером');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F6F2] flex items-center justify-center p-4">
      <div className="w-full max-w-[380px] bg-[#FFFFFF] border border-[#D8D5CE]">
        <div className="px-6 py-5 border-b border-[#D8D5CE] flex items-center justify-between">
          <div>
            <img
              src="/images/logo-light.png"
              alt="COMBO.UZ"
              className="h-8 w-auto object-contain mb-2"
            />
            <div className="font-mono-tabular text-[11px] tracking-[0.08em] text-[#5B5E66] uppercase">
              OPS // СИСТЕМА УЧЕТА
            </div>
            <h1 className="text-[18px] font-semibold tracking-[-0.02em] text-[#16171A] mt-0.5">
              Вход в админ-панель
            </h1>
          </div>
          <Lock className="w-4 h-4 text-[#5B5E66]" strokeWidth={1.5} />
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 border border-[#B42318] bg-[#FFFFFF] text-[#B42318] text-[13px] rounded-[2px]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[12px] font-medium text-[#5B5E66] uppercase tracking-[0.04em] mb-1.5">
              Логин
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              placeholder="admin"
              className="w-full h-10 px-3 bg-[#FFFFFF] border border-[#D8D5CE] rounded-[2px] text-[14px] text-[#16171A] focus:outline-none focus:border-[#16171A]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#5B5E66] uppercase tracking-[0.04em] mb-1.5">
              Пароль
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full h-10 px-3 bg-[#FFFFFF] border border-[#D8D5CE] rounded-[2px] text-[14px] text-[#16171A] focus:outline-none focus:border-[#16171A]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 bg-[#16171A] text-[#FFFFFF] text-[14px] font-medium rounded-[2px] hover:bg-[#B84A24] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Проверка...' : 'Войти в панель'}
          </button>
        </form>
      </div>
    </div>
  );
}
