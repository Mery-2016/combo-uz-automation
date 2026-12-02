import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { addDaysToDateStr, getTashkentNow } from '@/lib/constants';
import { getNearestAvailableSlot, getSlotsForDate } from '@/lib/slots';

const dateQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
    .optional(),
  days: z.coerce.number().int().min(1).max(30).optional(),
  specialistId: z.coerce.number().int().positive().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const searchParams = Object.fromEntries(req.nextUrl.searchParams.entries());
    const parsed = dateQuerySchema.safeParse(searchParams);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid query parameters', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { dateStr: today } = getTashkentNow();
    const specId = parsed.data.specialistId ?? null;

    if (parsed.data.date) {
      const result = await getSlotsForDate(parsed.data.date, specId);
      return NextResponse.json(result);
    }

    const daysCount = parsed.data.days ?? 14;
    const days = [];
    for (let i = 0; i < daysCount; i++) {
      const d = addDaysToDateStr(today, i);
      days.push(await getSlotsForDate(d, specId));
    }
    const nearest = await getNearestAvailableSlot(daysCount, specId);

    return NextResponse.json({
      today,
      specialistId: specId,
      nearest,
      days,
    });
  } catch (err) {
    console.error('[GET /api/public/slots] Error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
