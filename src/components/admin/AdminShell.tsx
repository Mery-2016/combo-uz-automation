'use client';

import {
  Calendar,
  ClipboardList,
  ExternalLink,
  Layers,
  LogOut,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';

interface AdminShellProps {
  adminSlug: string;
  children: React.ReactNode;
}

export function AdminShell({ adminSlug, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const base = `/${adminSlug}`;
  const navItems = [
    { href: base, label: 'Заявки', icon: ClipboardList, exact: true },
    { href: `${base}/schedule`, label: 'Календарь слотов', icon: Calendar, exact: false },
    { href: `${base}/catalog`, label: 'Каталог систем', icon: Layers, exact: false },
    { href: `${base}/specialists`, label: 'Специалисты', icon: UserCheck, exact: false },
    { href: `${base}/clients`, label: 'Клиенты', icon: Users, exact: false },
    { href: `${base}/finance`, label: 'Финансы', icon: Wallet, exact: false },
  ];

  async function handleLogout() {
    setLoggingOut(true);
    await fetch('/api/admin/auth/logout', { method: 'POST' });
    router.push(`${base}/login`);
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F4F7FA] text-[#0B0E14]">
      {/* Fixed Left Rail (#0B0E14) */}
      <aside className="w-full lg:w-[220px] lg:min-h-screen bg-[#0B0E14] text-[#FFFFFF] flex flex-col shrink-0 border-b lg:border-b-0 lg:border-r border-[#2B2D33]">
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
      <main className="flex-1 min-w-0 bg-[#F4F7FA]">{children}</main>
    </div>
  );
}
