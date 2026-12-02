import { asc, eq } from 'drizzle-orm';
import { getDb, type AppDb } from '@/db';
import { catalogSystems } from '@/db/schema';
import { CATALOG_SYSTEMS } from './constants';

export interface CatalogSystemDTO {
  dbId: number;
  id: string;
  index: string;
  sortOrder: number;
  title: { ru: string; uz: string };
  subtitle: { ru: string; uz: string };
  lightTransmission: string;
  widthRange: string;
  pricePerSqmUzs: number;
  priceLabel: { ru: string; uz: string } | null;
  warrantyMonths: number;
  image: string;
  specs: { ru: string[]; uz: string[] };
  isActive: boolean;
  updatedAt: string;
}

function parseSpecsJson(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((v) => String(v).trim()).filter(Boolean);
    }
  } catch {
    // Fallback to newline split if plain text was ever stored
    return raw
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

export function mapCatalogRowToDTO(
  row: typeof catalogSystems.$inferSelect
): CatalogSystemDTO {
  return {
    dbId: row.id,
    id: row.slug,
    index: row.displayIndex,
    sortOrder: row.sortOrder,
    title: { ru: row.titleRu, uz: row.titleUz },
    subtitle: { ru: row.subtitleRu, uz: row.subtitleUz },
    lightTransmission: row.lightTransmission,
    widthRange: row.widthRange,
    pricePerSqmUzs: row.pricePerSqmUzs,
    priceLabel:
      row.priceLabelRu || row.priceLabelUz
        ? {
            ru: row.priceLabelRu || row.priceLabelUz || '',
            uz: row.priceLabelUz || row.priceLabelRu || '',
          }
        : null,
    warrantyMonths: row.warrantyMonths,
    image: row.imageUrl,
    specs: {
      ru: parseSpecsJson(row.specsRu),
      uz: parseSpecsJson(row.specsUz),
    },
    isActive: row.isActive,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function ensureCatalogSeeded(dbArg?: AppDb): Promise<void> {
  const db = dbArg ?? (await getDb());
  const existing = await db
    .select({ id: catalogSystems.id })
    .from(catalogSystems)
    .limit(1);

  if (existing.length > 0) return;

  await db
    .insert(catalogSystems)
    .values(
      CATALOG_SYSTEMS.map((sys, idx) => ({
        slug: sys.id,
        displayIndex: sys.index,
        sortOrder: idx + 1,
        titleRu: sys.title.ru,
        titleUz: sys.title.uz,
        subtitleRu: sys.subtitle.ru,
        subtitleUz: sys.subtitle.uz,
        lightTransmission: sys.lightTransmission,
        widthRange: sys.widthRange,
        pricePerSqmUzs: sys.pricePerSqmUzs,
        priceLabelRu: sys.priceLabel?.ru ?? null,
        priceLabelUz: sys.priceLabel?.uz ?? null,
        warrantyMonths: sys.warrantyMonths,
        imageUrl: sys.image,
        specsRu: JSON.stringify(sys.specs.ru),
        specsUz: JSON.stringify(sys.specs.uz),
        isActive: true,
      }))
    )
    .onConflictDoNothing({ target: catalogSystems.slug });
}

export async function getCatalogSystems(options?: {
  includeInactive?: boolean;
}): Promise<CatalogSystemDTO[]> {
  const db = await getDb();
  await ensureCatalogSeeded(db);

  const query = db.select().from(catalogSystems);
  const rows = options?.includeInactive
    ? await query.orderBy(asc(catalogSystems.sortOrder), asc(catalogSystems.id))
    : await query
        .where(eq(catalogSystems.isActive, true))
        .orderBy(asc(catalogSystems.sortOrder), asc(catalogSystems.id));

  return rows.map(mapCatalogRowToDTO);
}
