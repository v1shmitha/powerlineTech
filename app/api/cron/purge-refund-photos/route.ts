import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/engine/lib/prisma";
import { createAdminClient, REFUND_EVIDENCE_BUCKET } from "@/engine/lib/supabase/admin";
import { REFUND_PHOTO_RETENTION_DAYS } from "@/lib/refund-photos";

// Deletes refund evidence photos 90 days after the refund closed (refunded,
// rejected or cancelled). Long enough for card chargeback disputes, without
// keeping customers' photos forever.
//
// Files must be deleted through the Storage API (deleting rows from
// storage.objects in SQL leaves the files behind), so this runs as an HTTP
// endpoint. It is called daily by pg_cron + pg_net
// (supabase/cron/purge-refund-photos.sql) and requires CRON_SECRET.

const BATCH = 50;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  // Unlike the other cron routes this one deletes customer files, so it
  // refuses to run at all without a secret configured.
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cutoff = new Date(Date.now() - REFUND_PHOTO_RETENTION_DAYS * 24 * 60 * 60 * 1000);

  const due = await prisma.refund.findMany({
    where: {
      photosPurgedAt: null,
      photoPaths: { isEmpty: false },
      OR: [
        { status: "REFUNDED", refundedAt: { lt: cutoff } },
        { status: { in: ["REJECTED", "CANCELLED"] }, updatedAt: { lt: cutoff } },
      ],
    },
    select: { id: true, photoPaths: true },
    take: BATCH,
  });

  const storage = createAdminClient().storage.from(REFUND_EVIDENCE_BUCKET);
  let purged = 0;
  const failed: string[] = [];

  for (const r of due) {
    const { error } = await storage.remove(r.photoPaths);
    if (error) {
      console.error(`Purge failed for refund ${r.id}:`, error);
      failed.push(r.id);
      continue;
    }
    await prisma.refund.update({
      where: { id: r.id },
      data: { photoPaths: [], photosPurgedAt: new Date() },
    });
    purged++;
  }

  return NextResponse.json({ ok: failed.length === 0, purged, failed, cutoff: cutoff.toISOString() });
}
