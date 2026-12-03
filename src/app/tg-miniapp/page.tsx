import { MiniAppClient } from '@/components/miniapp/MiniAppClient';
import { getCatalogSystems } from '@/lib/catalog';
import { addDaysToDateStr, getTashkentNow } from '@/lib/constants';
import { getNearestAvailableSlot, getSlotsForDate } from '@/lib/slots';

export const dynamic = 'force-dynamic';

export default async function TelegramMiniAppPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const initialTab =
    sp.tab === 'bookings' || sp.tab === 'calc' ? sp.tab : 'book';

  const { dateStr: today } = getTashkentNow();
  const dateStrings = Array.from({ length: 14 }, (_, i) => addDaysToDateStr(today, i));

  const [days, nearest, catalogSystems] = await Promise.all([
    Promise.all(dateStrings.map((d) => getSlotsForDate(d))),
    getNearestAvailableSlot(14),
    getCatalogSystems(),
  ]);

  const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'bazaklientov_bot';

  return (
    <MiniAppClient
      initialDays={days}
      initialNearest={nearest}
      initialCatalogSystems={catalogSystems}
      initialTab={initialTab}
      botUsername={botUsername}
    />
  );
}
