'use client';

import {
  Calendar,
  ClipboardList,
  ExternalLink,
  Layers,
  LogOut,
  Shield,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useState } from 'react';
import type { AdminRole } from '@/db/schema';
import {
  canAccessFinance,
  canManageUsers,
  canViewClients,
  ROLE_META,
} from '@/lib/rbac';

export interface AdminSessionUser {
  id: string;
  login: string;
  role: AdminRole;
}

const AdminSessionContext = createContext<{
  user: AdminSessionUser | null;
  loading: boolean;
}>({
  user: null,
  loading: true,
});

export function useAdminSession() {
  return useContext(AdminSessionContext);
}

interface AdminShellProps {
  adminSlug: string;
  children: React.ReactNode;
}

export function AdminShell({ adminSlug, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [user, setUser] = useState<AdminSessionUser | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { admin?: AdminSessionUser } | null) => {
        if (!cancelled) {
          setUser(data?.admin ?? null);
          setSessionLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setSessionLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const base = `/${adminSlug}`;
  const role: AdminRole = user?.role ?? 'client';

  const allNavItems = [
    { href: base, label: 'Заявки', icon: ClipboardList, exact: true, visible: true },
    {
      href: `${base}/schedule`,
      label: 'Календарь слотов',
      icon: Calendar,
      exact: false,
      visible: true,
    },
    {
      href: `${base}/catalog`,
      label: 'Каталог систем',
      icon: Layers,
      exact: false,
      visible: true,
    },
    {
      href: `${base}/specialists`,
      label: 'Специалисты',
      icon: UserCheck,
      exact: false,
      visible: true,
    },
    {
      href: `${base}/clients`,
      label: 'Клиенты',
      icon: Users,
      exact: false,
      visible: !sessionLoading && canViewClients(role),
    },
    {
      href: `${base}/finance`,
      label: 'Финансы',
      icon: Wallet,
      exact: false,
      visible: !sessionLoading && canAccessFinance(role),
    },
    {
      href: `${base}/users`,
      label: 'Роли и доступы',
      icon: Shield,
      exact: false,
      visible: !sessionLoading && canManageUsers(role),
    },
  ];

  const navItems = allNavItems.filter((item) => item.visible);
  const roleMeta = user ? ROLE_META[user.role] : null;

  async function handleLogout() {
    setLoggingOut(true);
    await fetch('/api/admin/auth/logout', { method: 'POST' });
    router.push(`${base}/login`);
    router.refresh();
  }

  return (
    <AdminSessionContext.Provider value={{ user, loading: sessionLoading }}>
      <div className="min-h-screen flex flex-col lg:flex-row bg-[#F4F7FA] text-[#0B0E14]">
        {/* Fixed Left Rail (#0B0E14) */}
        <aside className="w-full lg:w-[230px] lg:min-h-screen bg-[#0B0E14] text-[#FFFFFF] flex flex-col shrink-0 border-b lg:border-b-0 lg:border-r border-[#2B2D33]">
          <div className="px-5 py-4 border-b border-[#2B2D33] flex items-center justify-between lg:block">
            <div>
              <img
                src="/images/logo-dark.png"
                alt="COMBO.UZ"
                className="h-8 w-auto object-contain"
              />
              <div className="font-mono-tabular text-[11px] text-[#8E929B] mt-1.5">
                OPS // TASHKENT
              </div>
              {user && roleMeta && (
                <div className="mt-2.5 px-2.5 py-1.5 bg-[#161A22] border border-[#2B2D33] rounded-[2px]">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono-tabular text-[#FFFFFF] font-semibold truncate">
                      {user.login}
                    </span>
                    <span className="text-[#14A9CE] font-medium shrink-0">
                      {roleMeta.label}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#8E929B] mt-0.5">
                    {roleMeta.shortScope}
                  </div>
                </div>
              )}
            </div>
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="lg:hidden inline-flex items-center gap-1.5 text-[12px] text-[#D1DBE5] hover:text-white cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
              Выход
            </button>
          </div>

          <nav className="flex lg:flex-col overflow-x-auto lg:overflow-visible p-2 gap-1 flex-1">
            {navItems.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 px-3 py-2.5 text-[13px] font-medium rounded-[2px] whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#0B6E99] text-[#FFFFFF]'
                      : 'text-[#C8C6BE] hover:bg-[#222429] hover:text-[#FFFFFF]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:flex flex-col gap-1 p-3 border-t border-[#2B2D33]">
            <Link
              href="/"
              target="_blank"
              className="flex items-center justify-between px-3 py-2 text-[12px] text-[#8E929B] hover:text-[#FFFFFF] rounded-[2px] transition-colors"
            >
              <span>Открыть сайт</span>
              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
            </Link>
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex items-center gap-2 px-3 py-2 text-[12px] text-[#C8C6BE] hover:bg-[#222429] hover:text-[#FFFFFF] rounded-[2px] text-left cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>{loggingOut ? 'Выход...' : 'Выйти из системы'}</span>
            </button>
          </div>
        </aside>

        {/* Light Working Area */}
        <main className="flex-1 min-w-0 bg-[#F4F7FA]">
          {user && user.role !== 'owner' && (
            <div className="px-6 py-2 bg-[#0B0E14] text-[#FFFFFF] border-b border-[#2B2D33] flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <div>
                <span className="font-semibold text-[#2CE3F6]">
                  Роль: {ROLE_META[user.role].label} ({ROLE_META[user.role].shortScope})
                </span>
                <span className="text-[#C8C6BE] ml-2">
                  {ROLE_META[user.role].description}
                </span>
              </div>
            </div>
          )}
          {children}
        </main>
      </div>
    </AdminSessionContext.Provider>
  );
}
