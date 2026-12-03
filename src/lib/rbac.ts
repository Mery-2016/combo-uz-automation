import type { AdminRole } from '@/db/schema';

export const ROLE_META: Record<
  AdminRole,
  {
    label: string;
    shortScope: string;
    description: string;
    badgeClass: string;
  }
> = {
  client: {
    label: 'Клиент',
    shortScope: 'Только просмотр',
    description:
      'Просмотр заявок, слотов выезда, каталога систем и прайса без возможности изменений и доступа к финансам.',
    badgeClass: 'bg-[#EBF1F6] text-[#0B6E99] border border-[#0B6E99]/40',
  },
  manager: {
    label: 'Менеджер',
    shortScope: 'Только запись',
    description:
      'Приём и редактирование заявок на замер, управление статусами/переносами и просмотр клиентов без доступа к финансам, ценам и настройкам.',
    badgeClass: 'bg-[#FEF3C7] text-[#92400E] border border-[#D97706]/40',
  },
  owner: {
    label: 'Владелец',
    shortScope: 'Полные права',
    description:
      'Полный доступ ко всем разделам: заявки, календарь слотов, каталог и цены, специалисты, финансы и управление ролями.',
    badgeClass: 'bg-[#DCFCE7] text-[#15803D] border border-[#16A34A]/40',
  },
};

export function canManageBookings(role: AdminRole): boolean {
  return role === 'owner' || role === 'manager';
}

export function canViewClients(role: AdminRole): boolean {
  return role === 'owner' || role === 'manager';
}

export function canManageCatalog(role: AdminRole): boolean {
  return role === 'owner';
}

export function canManageSchedule(role: AdminRole): boolean {
  return role === 'owner';
}

export function canManageSpecialists(role: AdminRole): boolean {
  return role === 'owner';
}

export function canAccessFinance(role: AdminRole): boolean {
  return role === 'owner';
}

export function canManageUsers(role: AdminRole): boolean {
  return role === 'owner';
}
