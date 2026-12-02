import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { specialists } from '@/db/schema';
import { requireAdminFromRequest } from '@/lib/auth';

const patchSpecialistSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  roleTitleRu: z.string().trim().min(2).max(120).optional(),
  roleTitleUz: z.string().trim().min(2).max(120).optional(),
  specialty: z.string().trim().max(64).optional(),
  districts: z.string().trim().optional(),
  experienceYears: z.coerce.number().int().min(0).max(50).optional(),
  phone: z.string().trim().max(20).nullable().optional(),
  bioRu: z.string().trim().max(500).nullable().optional(),
  bioUz: z.string().trim().max(500).nullable().optional(),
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
  const specId = Number(id);
  if (!Number.isInteger(specId) || specId <= 0) {
    return NextResponse.json({ error: 'Invalid specialist id' }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchSpecialistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed' }, { status: 400 });
  }

  const db = await getDb();
  const [updated] = await db
    .update(specialists)
    .set(parsed.data)
    .where(eq(specialists.id, specId))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: 'Specialist not found' }, { status: 404 });
  }

  return NextResponse.json({ specialist: updated });
}
