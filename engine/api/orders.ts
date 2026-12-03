"use server";

import { prisma } from "@/engine/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/engine/lib/supabase/server";
import { OrderStatus, PaymentStatus } from "@prisma/client";
import { sendShippingUpdateEmail } from "@/engine/lib/email";
import { storeConfig } from "@/engine/lib/config";

export async function updateOrder(orderId: string, formData: FormData) {
  await requireAdmin();

  const status = formData.get("status") as OrderStatus;
  const paymentStatus = formData.get("paymentStatus") as PaymentStatus;
  const notes = formData.get("notes") as string;

  const previous = await prisma.order.findUnique({
    where: { id: orderId },
    select: { shippedAt: true, deliveredAt: true },
  });

  await prisma.order.update({
    where: { id: orderId },
    data: {
      status,
      paymentStatus,
      notes: notes || null,
      // Record when the order first reached each stage (customer timeline,
      // auto-delivery and the refund window use these).
      ...(status === "SHIPPED" && !previous?.shippedAt ? { shippedAt: new Date() } : {}),
      ...(status === "DELIVERED" && !previous?.deliveredAt
        ? { deliveredAt: new Date(), ...(previous?.shippedAt ? {} : { shippedAt: new Date() }) }
        : {}),
    },
  });

  if (status === "SHIPPED") {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true },
    });

    if (order) {
      await sendShippingUpdateEmail({
        to: order.customer.email,
        orderNumber: order.orderNumber,
        customerName: `${order.customer.firstName} ${order.customer.lastName}`,
        storeName: storeConfig.name,
      });
    }
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  redirect("/admin/orders");
}

export async function deleteOrder(orderId: string) {
  await requireAdmin();

  await prisma.order.delete({
    where: { id: orderId },
  });

  revalidatePath("/admin/orders");
  redirect("/admin/orders");
}

/**
 * Customer confirms they've received a shipped order. Only the order's own
 * customer can do this, and only while it is SHIPPED. Payment status is not
 * changed here: for cash-on-delivery the store records the collected cash
 * itself from the admin.
 */
export async function confirmOrderDelivered(orderId: string) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) return { error: "Please sign in again." };

  // updateMany with the status in the filter makes this a single atomic
  // check-and-set: nothing changes unless the order is still SHIPPED.
  const { count } = await prisma.order.updateMany({
    where: { id: orderId, customerId: data.user.id, status: "SHIPPED" },
    data: { status: "DELIVERED", deliveredAt: new Date() },
  });

  if (count === 0) {
    return { error: "This order can't be marked as received right now. Please refresh the page." };
  }

  revalidatePath("/account/orders");
  revalidatePath(`/account/orders/${orderId}`);
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  return { success: true };
}

export async function cancelOrder(orderId: string) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) return { error: "Not logged in" };

  const order = await prisma.order.findUnique({
    where: { id: orderId, customerId: data.user.id },
    select: { status: true, paymentStatus: true },
  });

  if (!order) return { error: "Order not found" };

  if (!["PENDING", "FAILED"].includes(order.paymentStatus)) {
    return { error: "This order cannot be cancelled." };
  }

  await prisma.order.update({
    where: { id: orderId },
    data: { status: "CANCELLED" },
  });

  revalidatePath("/account/orders");
  return { success: true };
}
