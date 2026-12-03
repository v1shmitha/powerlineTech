import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/engine/lib/prisma";

// Orders left unpaid for longer than this are auto-cancelled.
// Stock is only decremented on successful payment (see /api/payhere/notify),
// so a stale PENDING order holds no stock. Coupon uses, however, are taken at
// order creation (engine/api/checkout.ts) and are released here.
//
// Normally this runs on a schedule via pg_cron (supabase/cron/cancel-stale-orders.sql).
// This endpoint is kept for manual runs or an external scheduler, and must use
// the same rules.
const STALE_AFTER_MINUTES = 60;

export async function GET(request: NextRequest) {
  // Callers must send `Authorization: Bearer <CRON_SECRET>` when CRON_SECRET is set.
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const cutoff = new Date(Date.now() - STALE_AFTER_MINUTES * 60 * 1000);

  const cancelled = await prisma.$transaction(async (tx) => {
    // updateManyAndReturn only returns rows it actually changed, so an order the
    // PayHere webhook marks paid mid-run is neither cancelled nor has its coupon released.
    const rows = await tx.order.updateManyAndReturn({
      where: {
        status: "PENDING",
        paymentStatus: "PENDING",
        createdAt: { lt: cutoff },
      },
      data: { status: "CANCELLED" },
      select: { couponCode: true },
    });

    const usesByCode = new Map<string, number>();
    for (const { couponCode } of rows) {
      if (couponCode) usesByCode.set(couponCode, (usesByCode.get(couponCode) ?? 0) + 1);
    }

    for (const [code, uses] of usesByCode) {
      await tx.coupon.updateMany({
        where: { code, usedCount: { gte: uses } },
        data: { usedCount: { decrement: uses } },
      });
    }

    return rows.length;
  });

  return NextResponse.json({
    ok: true,
    cancelled,
    cutoff: cutoff.toISOString(),
  });
}
