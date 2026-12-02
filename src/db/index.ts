import { PGlite } from '@electric-sql/pglite';
import { Pool } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-serverless';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import * as schema from './schema';
import { ensurePgliteSchema } from './bootstrap';

export type AppDb = ReturnType<typeof drizzlePglite<typeof schema>>;

type GlobalDbState = {
  __comboPglite?: PGlite;
  __comboNeonPool?: Pool;
  __comboDb?: AppDb;
  __comboSchemaReady?: Promise<void>;
};

const globalState = globalThis as unknown as GlobalDbState;

function createDb(): { db: AppDb; ready: Promise<void> } {
  const driver = (process.env.DB_DRIVER || 'pglite').toLowerCase();

  if (driver === 'neon') {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error('DATABASE_URL is required when DB_DRIVER=neon');
    }
    if (!globalState.__comboNeonPool) {
      globalState.__comboNeonPool = new Pool({ connectionString: url });
    }
    const db = drizzleNeon(globalState.__comboNeonPool, { schema }) as unknown as AppDb;
    return { db, ready: Promise.resolve() };
  }

  const dataDir = process.env.PGLITE_DATA_DIR || './.local-pgdata';
  if (!globalState.__comboPglite) {
    globalState.__comboPglite = new PGlite(dataDir);
  }
  const client = globalState.__comboPglite;
  const db = drizzlePglite(client, { schema });

  if (!globalState.__comboSchemaReady) {
    globalState.__comboSchemaReady = ensurePgliteSchema(client);
  }

  return { db, ready: globalState.__comboSchemaReady };
}

export function getRawPglite(): PGlite | null {
  return globalState.__comboPglite ?? null;
}

export async function getDb(): Promise<AppDb> {
  if (!globalState.__comboDb) {
    const { db, ready } = createDb();
    globalState.__comboDb = db;
    await ready;
  } else if (globalState.__comboSchemaReady) {
    await globalState.__comboSchemaReady;
  }
  return globalState.__comboDb;
}
