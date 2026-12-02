import 'dotenv/config';
import { config } from 'dotenv';
config({ path: '.env.local' });

import { PGlite } from '@electric-sql/pglite';
import { Pool } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-serverless';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { sql } from 'drizzle-orm';
import * as schema from '../src/db/schema';

async function main() {
  const neonUrl = process.env.DATABASE_URL;
  if (!neonUrl) {
    throw new Error('DATABASE_URL is missing in .env.local. Set your Neon connection string first.');
  }

  const dataDir = process.env.PGLITE_DATA_DIR || './.local-pgdata';
  const pglite = new PGlite(dataDir);
  const localDb = drizzlePglite(pglite, { schema });

  const neonPool = new Pool({ connectionString: neonUrl });
  const neonDb = drizzleNeon(neonPool, { schema });

  console.log('[export] Reading local PGlite data from:', dataDir);

  const [
    adminsRows,
    clientsRows,
    specialistsRows,
    slotRulesRows,
    slotOverridesRows,
    bookingsRows,
    accountingRows,
    logsRows,
  ] = await Promise.all([
    localDb.select().from(schema.admins),
    localDb.select().from(schema.clients),
    localDb.select().from(schema.specialists),
    localDb.select().from(schema.slotRules),
    localDb.select().from(schema.slotOverrides),
    localDb.select().from(schema.bookings),
    localDb.select().from(schema.ordersAccounting),
    localDb.select().from(schema.notificationLogs),
  ]);

  console.log(
    `[export] Found: ${adminsRows.length} admins, ${clientsRows.length} clients, ${specialistsRows.length} specialists, ` +
      `${slotRulesRows.length} slot_rules, ${slotOverridesRows.length} slot_overrides, ` +
      `${bookingsRows.length} bookings, ${accountingRows.length} orders_accounting, ` +
      `${logsRows.length} notification_logs`
  );

  if (adminsRows.length > 0) {
    await neonDb.insert(schema.admins).values(adminsRows).onConflictDoNothing();
  }
  if (clientsRows.length > 0) {
    await neonDb.insert(schema.clients).values(clientsRows).onConflictDoNothing();
  }
  if (specialistsRows.length > 0) {
    await neonDb.insert(schema.specialists).values(specialistsRows).onConflictDoNothing();
  }
  if (slotRulesRows.length > 0) {
    await neonDb.insert(schema.slotRules).values(slotRulesRows).onConflictDoNothing();
  }
  if (slotOverridesRows.length > 0) {
    await neonDb.insert(schema.slotOverrides).values(slotOverridesRows).onConflictDoNothing();
  }
  if (bookingsRows.length > 0) {
    await neonDb.insert(schema.bookings).values(bookingsRows).onConflictDoNothing();
  }
  if (accountingRows.length > 0) {
    await neonDb.insert(schema.ordersAccounting).values(accountingRows).onConflictDoNothing();
  }
  if (logsRows.length > 0) {
    await neonDb.insert(schema.notificationLogs).values(logsRows).onConflictDoNothing();
  }

  // Sync serial sequences in Neon so subsequent inserts do not collide
  await neonDb.execute(
    sql`SELECT setval(pg_get_serial_sequence('bookings', 'id'), GREATEST(COALESCE((SELECT MAX(id) FROM bookings), 1000), 1000));`
  );
  await neonDb.execute(
    sql`SELECT setval(pg_get_serial_sequence('slot_rules', 'id'), GREATEST(COALESCE((SELECT MAX(id) FROM slot_rules), 1), 1));`
  );
  await neonDb.execute(
    sql`SELECT setval(pg_get_serial_sequence('slot_overrides', 'id'), GREATEST(COALESCE((SELECT MAX(id) FROM slot_overrides), 1), 1));`
  );
  await neonDb.execute(
    sql`SELECT setval(pg_get_serial_sequence('specialists', 'id'), GREATEST(COALESCE((SELECT MAX(id) FROM specialists), 1), 1));`
  );

  await pglite.close();
  await neonPool.end();
  console.log('[export] Migration to Neon completed successfully.');
}

main().catch((err) => {
  console.error('[export] Failed:', err);
  process.exit(1);
});
