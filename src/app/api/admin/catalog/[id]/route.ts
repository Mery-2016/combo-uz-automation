import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { catalogSystems } from '@/db/schema';
import { requireAdminFromRequest } from '@/lib/auth';
import { mapCatalogRowToDTO } from '@/lib/catalog';

const patchCatalogSchema = z.object({
  displayIndex: z.string().trim().min(1).max(8).optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
  titleRu: z.string().trim().min(2).max(160).optional(),
  titleUz: z.string().trim().min(2).max(160).optional(),
  subtitleRu: z.string().trim().min(2).max(1000).optional(),
  subtitleUz: z.string().trim().min(2).max(1000).optional(),
  lightTransmission: z.string().trim().min(1).max(64).optional(),
  widthRange: z.string().trim().min(1).max(64).optional(),
  pricePerSqmUzs: z.coerce.number().int().min(0).max(50000000).optional(),
  priceLabelRu: z.string().trim().max(80).nullable().optional(),
  priceLabelUz: z.string().trim().max(80).nullable().optional(),
  warrantyMonths: z.coerce.number().int().min(0).max(120).optional(),
  imageUrl: z.string().trim().min(1).max(500).optional(),
  specsRu: z.array(z.string().trim().min(1)).optional(),
  specsUz: z.array(z.string().trim().min(1)).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const itemId = Number(id);
  if (!Number.isInteger(itemId) || itemId <= 0) {
    return NextResponse.json({ error: 'Invalid catalog item id' }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchCatalogSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Ошибка валидации', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const updatePayload: Partial<typeof catalogSystems.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (d.displayIndex !== undefined) updatePayload.displayIndex = d.displayIndex;
  if (d.sortOrder !== undefined) updatePayload.sortOrder = d.sortOrder;
  if (d.titleRu !== undefined) updatePayload.titleRu = d.titleRu;
  if (d.titleUz !== undefined) updatePayload.titleUz = d.titleUz;
  if (d.subtitleRu !== undefined) updatePayload.subtitleRu = d.subtitleRu;
  if (d.subtitleUz !== undefined) updatePayload.subtitleUz = d.subtitleUz;
  if (d.lightTransmission !== undefined) updatePayload.lightTransmission = d.lightTransmission;
  if (d.widthRange !== undefined) updatePayload.widthRange = d.widthRange;
  if (d.pricePerSqmUzs !== undefined) updatePayload.pricePerSqmUzs = d.pricePerSqmUzs;
  if (d.priceLabelRu !== undefined) updatePayload.priceLabelRu = d.priceLabelRu || null;
  if (d.priceLabelUz !== undefined) updatePayload.priceLabelUz = d.priceLabelUz || null;
  if (d.warrantyMonths !== undefined) updatePayload.warrantyMonths = d.warrantyMonths;
  if (d.imageUrl !== undefined) updatePayload.imageUrl = d.imageUrl;
  if (d.specsRu !== undefined) updatePayload.specsRu = JSON.stringify(d.specsRu);
  if (d.specsUz !== undefined) updatePayload.specsUz = JSON.stringify(d.specsUz);
  if (d.isActive !== undefined) updatePayload.isActive = d.isActive;

  const db = await getDb();
  const [updated] = await db
    .update(catalogSystems)
    .set(updatePayload)
    .where(eq(catalogSystems.id, itemId))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: 'Система не найдена' }, { status: 404 });
  }

  revalidatePath('/');
  return NextResponse.json({ item: mapCatalogRowToDTO(updated) });
}
