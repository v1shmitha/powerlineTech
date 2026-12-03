import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/engine/lib/prisma";

// Shipped orders the customer never confirmed are marked DELIVERED this many
// days after they were shipped (shippedAt; older orders without it fall back
// to their last update).
// Keep in sync with AUTO_DELIVER_AFTER_DAYS in
// engine/components/orders/OrderStatusTimeline.tsx.
//
// Normally this runs on a schedule via pg_cron (supabase/cron/auto-deliver-orders.sql).
// This endpoint is kept for manual runs or an external scheduler, and must use
// the same rules.
const AUTO_DELIVER_AFTER_DAYS = 7;

export async function GET(request: NextRequest) {
  // Callers must send `Authorization: Bearer <CRON_SECRET>` when CRON_SECRET is set.
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const cutoff = new Date(Date.now() - AUTO_DELIVER_AFTER_DAYS * 24 * 60 * 60 * 1000);

  const { count } = await prisma.order.updateMany({
    where: {
      status: "SHIPPED",
      OR: [{ shippedAt: { lt: cutoff } }, { shippedAt: null, updatedAt: { lt: cutoff } }],
    },
    data: { status: "DELIVERED", deliveredAt: new Date() },
  });

  return NextResponse.json({ ok: true, delivered: count, cutoff: cutoff.toISOString() });
}
