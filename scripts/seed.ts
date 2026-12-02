import 'dotenv/config';
import { config } from 'dotenv';
config({ path: '.env.local' });

import bcrypt from 'bcryptjs';
import { count, eq } from 'drizzle-orm';
import { getDb, getRawPglite } from '../src/db';
import {
  admins,
  bookings,
  clients,
  notificationLogs,
  ordersAccounting,
  slotRules,
  specialists,
} from '../src/db/schema';

const DEFAULT_TIME_WINDOWS: Array<{ startTime: string; endTime: string }> = [
  { startTime: '09:00', endTime: '11:00' },
  { startTime: '11:00', endTime: '13:00' },
  { startTime: '14:00', endTime: '16:00' },
  { startTime: '16:00', endTime: '18:00' },
  { startTime: '18:00', endTime: '20:00' },
];

function getTashkentDateOffset(days: number): string {
  const now = new Date();
  const tashkentMs = now.getTime() + 5 * 60 * 60 * 1000 + days * 24 * 60 * 60 * 1000;
  return new Date(tashkentMs).toISOString().slice(0, 10);
}

async function main() {
  const db = await getDb();

  const login = process.env.SEED_ADMIN_LOGIN || 'admin';
  const password = process.env.SEED_ADMIN_PASSWORD || 'ComboAdmin2026!';
  const passwordHash = await bcrypt.hash(password, 12);

  const existingAdmin = await db.select().from(admins).where(eq(admins.login, login)).limit(1);
  if (existingAdmin.length === 0) {
    await db.insert(admins).values({
      login,
      passwordHash,
      role: 'owner',
    });
    console.log(`[seed] Created admin account: ${login}`);
  } else {
    console.log(`[seed] Admin account already exists: ${login}`);
  }

  // Seed slot rules for days 0..6 (0 = Sunday inactive by default, 1..6 active)
  for (let dayOfWeek = 0; dayOfWeek <= 6; dayOfWeek++) {
    const isActive = dayOfWeek !== 0;
    for (const win of DEFAULT_TIME_WINDOWS) {
      await db
        .insert(slotRules)
        .values({
          dayOfWeek,
          startTime: win.startTime,
          endTime: win.endTime,
          maxBookings: 3,
          isActive,
        })
        .onConflictDoNothing();
    }
  }
  console.log('[seed] Ensured default slot_rules (Mon-Sat active, Sun inactive)');

  // Seed default specialists if empty
  const [{ value: specCount }] = await db.select({ value: count() }).from(specialists);
  if (Number(specCount) === 0) {
    await db.insert(specialists).values([
      {
        fullName: 'Рустам Каримов',
        roleTitleRu: 'Старший инженер-замерщик',
        roleTitleUz: 'Katta muhandis-o‘lchovchi',
        specialty: 'combo,roller',
        districts: 'Mirzo Ulugbek,Yunusabad,Yashnobod,Mirabad',
        experienceYears: 7,
        phone: '+998901112233',
        bioRu: 'Специализируется на системах Комбо (День-Ночь) и Blackout с боковыми направляющими. Точный расчет допусков под скрытые ниши.',
        bioUz: 'Kombo (Kun-Tun) va yon yo‘naltiruvchili Blackout tizimlari bo‘yicha mutaxassis. Yashirin nishalar uchun aniq hisob-kitob.',
        isActive: true,
      },
      {
        fullName: 'Тимур Абдуллаев',
        roleTitleRu: 'Мастер по сложным проемам и Плиссе',
        roleTitleUz: 'Murakkab romlar va Plisse ustasi',
        specialty: 'plisse,horizontal,combo',
        districts: 'Yakkasaray,Chilonzor,Mirabad,Shayxontohur',
        experienceYears: 5,
        phone: '+998902223344',
        bioRu: 'Эксперт по монтажу на каждую створку, откидным рамам, арочным и панорамным окнам с фиксацией леской.',
        bioUz: 'Har bir tabaqaga alohida, ochiladigan romlar, arka va panoramali oynalarga o‘rnatish bo‘yicha mutaxassis.',
        isActive: true,
      },
      {
        fullName: 'Жасур Рахимов',
        roleTitleRu: 'Инженер универсального монтажа',
        roleTitleUz: 'Universal o‘rnatish muhandisi',
        specialty: 'all',
        districts: 'ALL',
        experienceYears: 4,
        phone: '+998903334455',
        bioRu: 'Выезжает по всем районам Ташкента со всеми 5 каталогами систем: Комбо, Blackout, Плиссе, горизонтальные и вертикальные жалюзи.',
        bioUz: 'Toshkentning barcha tumanlariga 5 turdagi tizim kataloglari bilan chiqadi: Kombo, Blackout, Plisse, gorizontal va vertikal jalyuzi.',
        isActive: true,
      },
    ]);
    console.log('[seed] Inserted 3 default specialists');
    // Ensure active rules allow parallel specialist bookings
    await db
      .update(slotRules)
      .set({ maxBookings: 3 })
      .where(eq(slotRules.isActive, true));
  }

  // Seed initial sample records only when bookings table is empty
  const [{ value: bookingCount }] = await db.select({ value: count() }).from(bookings);
  if (Number(bookingCount) === 0) {
    const today = getTashkentDateOffset(0);
    const tomorrow = getTashkentDateOffset(1);
    const yesterday = getTashkentDateOffset(-2);

    const [c1] = await db
      .insert(clients)
      .values({
        fullName: 'Alisher Karimov',
        phone: '+998901234567',
        language: 'uz',
        defaultDistrict: 'Mirzo Ulugbek',
        defaultAddress: 'Buyuk Ipak Yuli 42, kv 18',
      })
      .onConflictDoNothing()
      .returning();

    const [c2] = await db
      .insert(clients)
      .values({
        fullName: 'Елена Соколова',
        phone: '+998935554433',
        language: 'ru',
        defaultDistrict: 'Yakkasaray',
        defaultAddress: 'ул. Шота Руставели 28, кв 7',
      })
      .onConflictDoNothing()
      .returning();

    const [c3] = await db
      .insert(clients)
      .values({
        fullName: 'Sardorbek Tursunov',
        phone: '+998977778899',
        language: 'uz',
        defaultDistrict: 'Chilonzor',
        defaultAddress: 'Chilonzor 9-kvartal, 14-uy, 22-xona',
      })
      .onConflictDoNothing()
      .returning();

    if (c1 && c2 && c3) {
      const [b1] = await db
        .insert(bookings)
        .values({
          clientId: c1.id,
          source: 'landing',
          visitDate: tomorrow,
          timeSlot: '09:00-11:00',
          district: 'Mirzo Ulugbek',
          address: 'Buyuk Ipak Yuli 42, kv 18',
          productInterest: 'combo',
          status: 'NEW',
          clientNote: '3 ta deraza, oshxona va mehmonxona',
        })
        .returning();

      const [b2] = await db
        .insert(bookings)
        .values({
          clientId: c2.id,
          source: 'manual',
          visitDate: today,
          timeSlot: '16:00-18:00',
          district: 'Yakkasaray',
          address: 'ул. Шота Руставели 28, кв 7',
          productInterest: 'roller',
          mountType: 'sash',
          status: 'CONFIRMED',
          clientNote: 'Ткань Blackout в спальню',
        })
        .returning();

      const [b3] = await db
        .insert(bookings)
        .values({
          clientId: c3.id,
          source: 'telegram',
          visitDate: yesterday,
          timeSlot: '11:00-13:00',
          district: 'Chilonzor',
          address: 'Chilonzor 9-kvartal, 14-uy, 22-xona',
          productInterest: 'combo',
          mountType: 'wall',
          status: 'INSTALLED',
          adminNote: 'Монтаж выполнен в срок',
        })
        .returning();

      if (b1 && b2 && b3) {
        await db.insert(ordersAccounting).values([
          {
            bookingId: b1.id,
            windowsCount: 0,
            totalAreaSqm: '0',
            totalAmountUzs: 0,
            prepaymentUzs: 0,
            materialCostUzs: 0,
            paymentMethod: 'cash',
            paymentStatus: 'unpaid',
          },
          {
            bookingId: b2.id,
            windowsCount: 4,
            totalAreaSqm: '6.80',
            fabricCode: 'BLK-204 Sand',
            totalAmountUzs: 2150000,
            prepaymentUzs: 1000000,
            materialCostUzs: 1180000,
            paymentMethod: 'card',
            paymentStatus: 'partial',
          },
          {
            bookingId: b3.id,
            windowsCount: 6,
            totalAreaSqm: '11.40',
            fabricCode: 'CMB-108 Graphite',
            totalAmountUzs: 3420000,
            prepaymentUzs: 3420000,
            materialCostUzs: 1890000,
            paymentMethod: 'transfer',
            paymentStatus: 'paid',
            closedAt: new Date(),
          },
        ]);

        await db.insert(notificationLogs).values({
          bookingId: b1.id,
          clientId: c1.id,
          channel: 'telegram_client',
          eventType: 'CREATED',
          payloadText: `COMBO.UZ | Ariza #${b1.id} ro'yxatga olindi`,
          deliveryStatus: 'SKIPPED_NO_TG',
        });
      }
      console.log('[seed] Inserted 3 sample bookings with accounting records');
    }
  }

  const pglite = getRawPglite();
  if (pglite) {
    await pglite.close();
  }
  console.log('[seed] Done.');
}

main().catch((err) => {
  console.error('[seed] Failed:', err);
  process.exit(1);
});
