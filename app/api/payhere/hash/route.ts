import { NextRequest, NextResponse } from "next/server"
import { generatePayHereHash, formatAmount } from "@/engine/lib/payhere"
import { createClient } from "@/engine/lib/supabase/server"
import { prisma } from "@/engine/lib/prisma"

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()

  if (!data.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { orderId } = await req.json()

  if (!orderId) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 })
  }

  // The amount to sign always comes from the Payment row created at
  // checkout — never from the client. Otherwise anyone could request a hash
  // for an arbitrary lower amount and pay less than the order actually costs.
  const payment = await prisma.payment.findUnique({
    where: { payhereOrderId: orderId },
    include: { order: { select: { customerId: true } } },
  })

  if (!payment) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 })
  }

  if (payment.order.customerId !== data.user.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
  }

  const merchantId = process.env.PAYHERE_MERCHANT_ID!
  const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET!
  const currency = payment.currency
  const formattedAmount = formatAmount(Number(payment.amount))

  const hash = generatePayHereHash({
    merchantId,
    orderId,
    amount: formattedAmount,
    currency,
    merchantSecret,
  })

  return NextResponse.json({
    hash,
    merchantId,
    amount: formattedAmount,
    currency,
    sandbox: process.env.PAYHERE_SANDBOX === "true",
  })
}