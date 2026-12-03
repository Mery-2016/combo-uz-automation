import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { bookings, ordersAccounting } from '@/db/schema';
import { canAccessFinance, requireRoleFromRequest } from '@/lib/rbac-server';
import { addDaysToDateStr, getTashkentNow } from '@/lib/constants';

export async function GET(req: NextRequest) {
  const auth = await requireRoleFromRequest(req, ['owner', 'manager', 'client']);
  if (auth.errorResponse) return auth.errorResponse;
  const session = auth.session;

  try {
    const period = req.nextUrl.searchParams.get('period') || 'month';
    const { dateStr: today } = getTashkentNow();

    let fromDate: string | null = null;
    if (period === 'day') fromDate = today;
    else if (period === 'week') fromDate = addDaysToDateStr(today, -6);
    else if (period === 'month') fromDate = `${today.slice(0, 7)}-01`;

    const db = await getDb();
    const rows = await db
      .select({
        booking: bookings,
        accounting: ordersAccounting,
      })
      .from(bookings)
      .leftJoin(ordersAccounting, eq(ordersAccounting.bookingId, bookings.id));

    const todayVisits = rows
      .filter((r) => r.booking.visitDate === today && r.booking.status !== 'CANCELED')
      .sort((a, b) => a.booking.timeSlot.localeCompare(b.booking.timeSlot));

    const newBookingsCount = rows.filter((r) => r.booking.status === 'NEW').length;

    const filtered = fromDate
      ? rows.filter((r) => r.booking.visitDate >= fromDate!)
      : rows;

    let totalRevenueUzs = 0;
    let totalPrepaymentUzs = 0;
    let totalMaterialCostUzs = 0;
    let totalAreaSqm = 0;
    let totalWindows = 0;
    let nonCanceledCount = 0;
    let convertedOrdersCount = 0;

    const byStatus: Record<string, number> = {};
    const byDistrict: Record<string, { count: number; revenueUzs: number }> = {};

    for (const r of filtered) {
      byStatus[r.booking.status] = (byStatus[r.booking.status] ?? 0) + 1;

      if (r.booking.status === 'CANCELED') continue;
      nonCanceledCount++;

      const amount = Number(r.accounting?.totalAmountUzs ?? 0);
      const prepay = Number(r.accounting?.prepaymentUzs ?? 0);
      const cost = Number(r.accounting?.materialCostUzs ?? 0);
      const area = Number(r.accounting?.totalAreaSqm ?? 0);
      const windows = Number(r.accounting?.windowsCount ?? 0);

      totalRevenueUzs += amount;
      totalPrepaymentUzs += prepay;
      totalMaterialCostUzs += cost;
      totalAreaSqm += area;
      totalWindows += windows;

      if (
        amount > 0 ||
        ['IN_PRODUCTION', 'READY', 'INSTALLED'].includes(r.booking.status)
      ) {
        convertedOrdersCount++;
      }

      if (!byDistrict[r.booking.district]) {
        byDistrict[r.booking.district] = { count: 0, revenueUzs: 0 };
      }
      byDistrict[r.booking.district].count += 1;
      byDistrict[r.booking.district].revenueUzs += amount;
    }

    const includeFinance = canAccessFinance(session.role);
    const remainingBalanceUzs = includeFinance
      ? Math.max(0, totalRevenueUzs - totalPrepaymentUzs)
      : 0;
    const netMarginUzs = includeFinance ? totalRevenueUzs - totalMaterialCostUzs : 0;
    const conversionRate =
      nonCanceledCount > 0 ? Math.round((convertedOrdersCount / nonCanceledCount) * 100) : 0;

    return NextResponse.json({
      period,
      today,
      visitsTodayCount: todayVisits.length,
      nearestTodaySlot: todayVisits[0]?.booking.timeSlot ?? null,
      newBookingsCount,
      totalBookingsCount: filtered.length,
      nonCanceledCount,
      convertedOrdersCount,
      conversionRate,
      totalRevenueUzs: includeFinance ? totalRevenueUzs : 0,
      totalPrepaymentUzs: includeFinance ? totalPrepaymentUzs : 0,
      remainingBalanceUzs,
      totalMaterialCostUzs: includeFinance ? totalMaterialCostUzs : 0,
      netMarginUzs,
      totalAreaSqm: includeFinance ? Number(totalAreaSqm.toFixed(2)) : 0,
      totalWindows: includeFinance ? totalWindows : 0,
      byStatus,
      byDistrict: includeFinance ? byDistrict : {},
    });
  } catch (err) {
    console.error('[GET /api/admin/analytics/summary] Error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
