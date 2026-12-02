import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { CLIENT_LANGUAGES, PRODUCT_INTERESTS } from '@/db/schema';
import { processAssistantTurn } from '@/lib/assistant';
import { TASHKENT_DISTRICTS } from '@/lib/constants';

const assistantRequestSchema = z.object({
  draft: z.object({
    language: z.enum(CLIENT_LANGUAGES).default('ru'),
    specialistId: z.number().int().positive().nullable().optional(),
    specialistName: z.string().nullable().optional(),
    productInterest: z.enum(PRODUCT_INTERESTS).optional(),
    district: z.enum(TASHKENT_DISTRICTS).optional(),
    visitDate: z.string().optional(),
    timeSlot: z.string().optional(),
    fullName: z.string().optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    clientNote: z.string().optional(),
  }),
  message: z.string().max(500).optional(),
  action: z
    .object({
      type: z.enum([
        'select_specialist',
        'select_product',
        'select_district',
        'select_date',
        'select_slot',
        'submit_contact',
        'confirm',
        'reset',
      ]),
      value: z.string().optional(),
      fullName: z.string().optional(),
      phone: z.string().optional(),
      address: z.string().optional(),
    })
    .optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = assistantRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid assistant request', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const result = await processAssistantTurn(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    console.error('[POST /api/public/assistant] Error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
