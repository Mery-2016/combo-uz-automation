import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { catalogSystems } from '@/db/schema';
import { requireAdminFromRequest } from '@/lib/auth';
import { getCatalogSystems, mapCatalogRowToDTO } from '@/lib/catalog';

const createCatalogSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_-]{2,32}$/, 'Используйте латиницу, цифры, _ или -'),
  displayIndex: z.string().trim().min(1).max(8).default('11'),
  sortOrder: z.coerce.number().int().min(0).max(999).default(11),
  titleRu: z.string().trim().min(2).max(160),
  titleUz: z.string().trim().min(2).max(160),
  subtitleRu: z.string().trim().min(2).max(1000),
  subtitleUz: z.string().trim().min(2).max(1000),
  lightTransmission: z.string().trim().min(1).max(64),
  widthRange: z.string().trim().min(1).max(64),
  pricePerSqmUzs: z.coerce.number().int().min(0).max(50000000).default(0),
  priceLabelRu: z.string().trim().max(80).nullable().optional(),
  priceLabelUz: z.string().trim().max(80).nullable().optional(),
  warrantyMonths: z.coerce.number().int().min(0).max(120).default(24),
  imageUrl: z.string().trim().min(1).max(500).default('/images/system-combo.jpg'),
  specsRu: z.array(z.string().trim().min(1)).default([]),
  specsUz: z.array(z.string().trim().min(1)).default([]),
  isActive: z.boolean().default(true),
});

export async function GET(req: NextRequest) {
  const session = await requireAdminFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const items = await getCatalogSystems({ includeInactive: true });
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const session = await requireAdminFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createCatalogSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Ошибка валидации', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const db = await getDb();

  try {
    const [created] = await db
      .insert(catalogSystems)
      .values({
        slug: d.slug,
        displayIndex: d.displayIndex,
        sortOrder: d.sortOrder,
        titleRu: d.titleRu,
        titleUz: d.titleUz,
        subtitleRu: d.subtitleRu,
        subtitleUz: d.subtitleUz,
        lightTransmission: d.lightTransmission,
        widthRange: d.widthRange,
        pricePerSqmUzs: d.pricePerSqmUzs,
        priceLabelRu: d.priceLabelRu || null,
        priceLabelUz: d.priceLabelUz || null,
        warrantyMonths: d.warrantyMonths,
        imageUrl: d.imageUrl,
        specsRu: JSON.stringify(d.specsRu),
        specsUz: JSON.stringify(d.specsUz),
        isActive: d.isActive,
      })
      .returning();

    revalidatePath('/');
    return NextResponse.json({ item: mapCatalogRowToDTO(created) }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Система с таким идентификатором (slug) уже существует' },
      { status: 409 }
    );
  }
}
