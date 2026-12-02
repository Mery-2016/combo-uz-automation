import { asc, eq } from 'drizzle-orm';
import { LandingClient } from '@/components/landing/LandingClient';
import { getDb } from '@/db';
import { specialists } from '@/db/schema';
import { addDaysToDateStr, getTashkentNow } from '@/lib/constants';
import { getNearestAvailableSlot, getSlotsForDate } from '@/lib/slots';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { dateStr: today } = getTashkentNow();
  const dateStrings = Array.from({ length: 14 }, (_, i) => addDaysToDateStr(today, i));
  const db = await getDb();

  const [days, nearest, specialistRows] = await Promise.all([
    Promise.all(dateStrings.map((d) => getSlotsForDate(d))),
    getNearestAvailableSlot(14),
    db
      .select({
        id: specialists.id,
        fullName: specialists.fullName,
        roleTitleRu: specialists.roleTitleRu,
        roleTitleUz: specialists.roleTitleUz,
        experienceYears: specialists.experienceYears,
      })
      .from(specialists)
      .where(eq(specialists.isActive, true))
      .orderBy(asc(specialists.id)),
  ]);

  const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'bazaklientov_bot';
  const storeInfo = {
    phone: process.env.NEXT_PUBLIC_STORE_PHONE || '+998 90 123 45 67',
    phone2: process.env.NEXT_PUBLIC_STORE_PHONE_2 || '',
    addressRu:
      process.env.NEXT_PUBLIC_STORE_ADDRESS_RU ||
      'г. Ташкент, Мирзо-Улугбекский р-н, ул. Олтинтепа, 114',
    addressUz:
      process.env.NEXT_PUBLIC_STORE_ADDRESS_UZ ||
      "Toshkent sh., Mirzo Ulug'bek tumani, Oltintepa ko'chasi, 114",
    hoursRu: process.env.NEXT_PUBLIC_STORE_HOURS_RU || 'Пн – Сб: 09:00 – 20:00 (UTC+5)',
    hoursUz: process.env.NEXT_PUBLIC_STORE_HOURS_UZ || 'Du – Sha: 09:00 – 20:00 (UTC+5)',
    mapUrl: process.env.NEXT_PUBLIC_STORE_MAP_URL || 'https://yandex.uz/maps/?text=Ташкент',
  };

  return (
    <LandingClient
      initialDays={days}
      initialNearest={nearest}
      initialSpecialists={specialistRows}
      botUsername={botUsername}
      storeInfo={storeInfo}
    />
  );
}
