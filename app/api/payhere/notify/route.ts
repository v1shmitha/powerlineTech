import { NextRequest, NextResponse } from "next/server";
import { formatVariantLabel, getVariantColour } from "@/lib/variants";
import { verifyPayHereHash, formatAmount } from "@/engine/lib/payhere";
import { prisma } from "@/engine/lib/prisma";
import { sendOrderConfirmationEmail, sendAdminNewOrderEmail } from "@/engine/lib/email";
import { storeConfig } from "@/engine/lib/config";

export async function POST(req: NextRequest) {
  const formData = await req.formData();

  const merchantId = formData.get("merchant_id") as string;
  const orderId = formData.get("order_id") as string;
  const payherePaymentId = formData.get("payment_id") as string;
  const statusCode = formData.get("status_code") as string;
  const statusMessage = formData.get("status_message") as string;
  const amount = formData.get("payhere_amount") as string;
  const currency = formData.get("payhere_currency") as string;
  const md5sig = formData.get("md5sig") as string;
  const method = formData.get("method") as string;

  // Verify the hash
  const isValid = verifyPayHereHash({
    merchantId,
    orderId,
    amount,
    currency,
    statusCode,
    merchantSecret: process.env.PAYHERE_MERCHANT_SECRET!,
    receivedHash: md5sig,
  });

  if (!isValid) {
    console.error("PayHere hash verification failed for order:", orderId);
    return NextResponse.json({ error: "Invalid hash" }, { status: 400 });
  }

  // Find the payment record. A resumed order gets a new PayHere order_id per
  // attempt (`${orderNumber}-${timestamp}`), so a late notification for an
  // earlier attempt is matched back to its order by the order number.
  let payment = await prisma.payment.findUnique({
    where: { payhereOrderId: orderId },
    include: { order: { include: { items: true } } },
  });
  if (!payment && orderId) {
    const orderNumber = orderId.replace(/-\d+$/, "");
    payment = await prisma.payment.findFirst({
      where: { order: { orderNumber } },
      include: { order: { include: { items: true } } },
    });
  }

  if (!payment) {
    console.error("Payment record not found for order:", orderId);
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }

  const statusCodeNum = parseInt(statusCode, 10);

  // Idempotency: PayHere can send the same notification more than once, and
  // a resumed order can in theory be paid twice. Once an order is paid, never
  // re-apply stock, emails or a later failure status.
  if (payment.status === "COMPLETED") {
    if (statusCodeNum === 2 && payherePaymentId && payherePaymentId !== payment.payherePaymentId) {
      console.error(
        `PayHere notify: order ${payment.order.orderNumber} was already paid (${payment.payherePaymentId}); ` +
          `received another successful payment ${payherePaymentId}. Refund the duplicate in the PayHere portal.`
      );
    }
    return NextResponse.json({ status: "ok" });
  }

  // Defense in depth: /api/payhere/hash only ever signs the amount stored on
  // the Payment row, so this should always match — but if it somehow doesn't,
  // never let a "successful" notification with the wrong amount complete the
  // order.
  const amountMismatch =
    Math.abs(Number(amount) - Number(payment.amount)) > 0.01;

  if (statusCodeNum === 2 && amountMismatch) {
    console.error(
      `PayHere notify: amount mismatch for order ${orderId} — expected ${payment.amount}, received ${amount}. Treating as failed.`
    );
  }

  const paidSuccessfully = statusCodeNum === 2 && !amountMismatch;

  // Map PayHere status codes
  const paymentStatus =
    paidSuccessfully
      ? "COMPLETED"
      : statusCodeNum === 2 // success code, but amount didn't match
        ? "FAILED"
        : statusCodeNum === 0
          ? "FAILED"
          : statusCodeNum === -1
            ? "CANCELLED"
            : statusCodeNum === -2
              ? "CHARGEDBACK"
              : "PENDING";

  const orderStatus =
    paidSuccessfully
      ? "PROCESSING"
      : statusCodeNum === -1
        ? "CANCELLED"
        : "PENDING";

  // Map payment method
  const methodMap: Record<string, string> = {
    VISA: "CARD",
    MASTER: "CARD",
    AMEX: "CARD",
    "eZ Cash": "EZ_CASH",
    mCash: "EZ_CASH",
    Genie: "GENIE",
    FriMi: "FRIMI",
    iPay: "IPAY",
    HelaPay: "HELAPAY",
  };
  const mappedMethod = methodMap[method] ?? "OTHER";

  // Update payment record
  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      payherePaymentId,
      status: paymentStatus as any,
      method: mappedMethod as any,
      statusCode: statusCodeNum,
      statusMessage,
      notifyReceivedAt: new Date(),
    },
  });

  // Update order status
  await prisma.order.update({
    where: { id: payment.orderId },
    data: {
      status: orderStatus as any,
      paymentStatus: paymentStatus as any,
      paymentMethod: mappedMethod as any,
    },
  });

  // Decrement stock on successful payment only
  if (paidSuccessfully) {
    for (const item of payment.order.items) {
      await prisma.productVariant.update({
        where: { id: item.variantId },
        data: { stock: { decrement: item.quantity } },
      });
    }
  }
  
  if (paidSuccessfully) {
    const fullOrder = await prisma.order.findUnique({
      where: { id: payment.orderId },
      include: {
        customer: true,
        shippingAddress: true,
        items: {
          include: {
            variant: {
              include: { product: true },
            },
          },
        },
      },
    });

    if (fullOrder) {
      const emailItems = fullOrder.items.map((item) => {
        const attrs = item.variant.attributes as Record<string, string>;
        return {
          productName: item.variant.product.name,
          size: formatVariantLabel(attrs),
          colour: getVariantColour(attrs),
          quantity: item.quantity,
          unitPrice: Number(item.unitPrice),
          totalPrice: Number(item.totalPrice),
        };
      });
      const emailShippingAddress = {
        fullName: fullOrder.shippingAddress.fullName,
        addressLine1: fullOrder.shippingAddress.addressLine1,
        addressLine2: fullOrder.shippingAddress.addressLine2,
        city: fullOrder.shippingAddress.city,
        district: fullOrder.shippingAddress.district,
        phone: fullOrder.shippingAddress.phone,
      };

      await sendOrderConfirmationEmail({
        to: fullOrder.customer.email,
        orderNumber: fullOrder.orderNumber,
        customerName: `${fullOrder.customer.firstName} ${fullOrder.customer.lastName}`,
        items: emailItems,
        subtotal: Number(fullOrder.subtotal),
        shippingFee: Number(fullOrder.shippingFee),
        total: Number(fullOrder.total),
        shippingAddress: emailShippingAddress,
      });

      await sendAdminNewOrderEmail({
        orderId: fullOrder.id,
        orderNumber: fullOrder.orderNumber,
        customerName: `${fullOrder.customer.firstName} ${fullOrder.customer.lastName}`,
        customerEmail: fullOrder.customer.email,
        customerPhone: fullOrder.customer.phone ?? fullOrder.shippingAddress.phone,
        paymentMethod: mappedMethod,
        items: emailItems,
        total: Number(fullOrder.total),
        shippingAddress: emailShippingAddress,
      });
    }
  }

  console.log(`PayHere notify: order ${orderId} → ${paymentStatus}`);

  return NextResponse.json({ status: "ok" });
}
