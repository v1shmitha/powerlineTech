"use client";

import { useState } from "react";
import { useCart } from "@/engine/hooks/useCart";
import { useRouter } from "next/navigation";
import { createCheckoutOrder, createCODOrder } from "@/engine/api/checkout";
import { checkCoupon } from "@/engine/api/coupons";
import { storeConfig } from "@/engine/lib/config";
import type { PaymentMethodOption } from "@/config/storeTypeConfig";

const PAYMENT_METHOD_DETAILS: Record<
  PaymentMethodOption,
  { label: string; description: string; available: boolean }
> = {
  CARD: {
    label: "Pay Online",
    description: "Visa, Mastercard, eZ Cash · Secured by PayHere",
    available: true,
  },
  CASH_ON_DELIVERY: {
    label: "Cash on Delivery",
    description: "Pay in cash when your order arrives",
    available: true,
  },
  // Placeholder until KOKO merchant credentials arrive — flip `available`
  // and add its branch in handleCheckout to enable.
  KOKO: {
    label: "KOKO — Coming Soon",
    description: "Buy now, pay in 3 interest-free instalments",
    available: false,
  },
};

const paymentOptions = storeConfig.paymentMethods.map((method) => ({
  method,
  ...PAYMENT_METHOD_DETAILS[method],
}));

type Address = {
  id: string;
  label: string | null;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  district: string;
  province: string;
  postalCode: string | null;
  isDefault: boolean;
};

type Customer = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
};

export default function CheckoutClient({
  customer,
  savedAddresses,
}: {
  customer: Customer;
  savedAddresses: Address[];
}) {
  const { items, total, clearCart } = useCart();
  const router = useRouter();

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    savedAddresses.find((a) => a.isDefault)?.id ??
      savedAddresses[0]?.id ??
      null,
  );
  const [useNewAddress, setUseNewAddress] = useState(
    savedAddresses.length === 0,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodOption | null>(
    paymentOptions.find((o) => o.available)?.method ?? null,
  );

  const [couponInput, setCouponInput] = useState("");
  const [couponChecking, setCouponChecking] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
  } | null>(null);

  const [newAddress, setNewAddress] = useState({
    fullName: `${customer.firstName} ${customer.lastName}`,
    phone: customer.phone ?? "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    district: "",
    province: "",
    postalCode: "",
  });

  const cartTotal = total();
  // Display only — the server recomputes shipping from the verified subtotal.
  const shippingFee =
    cartTotal >= storeConfig.shipping.freeThreshold
      ? 0
      : storeConfig.shipping.flatRate;
  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const orderTotal = Math.max(0, cartTotal + shippingFee - discountAmount);

  function formatPrice(amount: number) {
    return new Intl.NumberFormat(storeConfig.locale, {
      style: "currency",
      currency: storeConfig.currency,
      minimumFractionDigits: 0,
    }).format(amount);
  }

  async function handleApplyCoupon() {
    if (!couponInput.trim()) return;
    setCouponChecking(true);
    setCouponError(null);

    const result = await checkCoupon(couponInput, cartTotal);

    setCouponChecking(false);

    if (result.error) {
      setCouponError(result.error);
      return;
    }

    setAppliedCoupon({ code: result.code!, discountAmount: result.discountAmount! });
    setCouponInput("");
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null);
    setCouponError(null);
  }

  async function handleCheckout() {
    if (items.length === 0) return;
    const selectedOption = paymentOptions.find((o) => o.method === paymentMethod);
    if (!selectedOption?.available) {
      setError("Please choose a payment method.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const selectedSaved = savedAddresses.find(
        (a) => a.id === selectedAddressId,
      );
      const shippingAddress =
        useNewAddress || !selectedAddressId || !selectedSaved
          ? newAddress
          : {
              fullName: selectedSaved.fullName,
              phone: selectedSaved.phone,
              addressLine1: selectedSaved.addressLine1,
              addressLine2: selectedSaved.addressLine2 ?? undefined,
              city: selectedSaved.city,
              district: selectedSaved.district,
              province: selectedSaved.province,
              postalCode: selectedSaved.postalCode ?? undefined,
            };

      const orderInput = {
        customerId: customer.id,
        // No price here — the server re-fetches each variant's real price
        // from the DB rather than trusting cart state, which is client-side
        // and could be tampered with.
        items: items.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
        })),
        shippingAddress,
        existingAddressId:
          !useNewAddress && selectedAddressId ? selectedAddressId : null,
        couponCode: appliedCoupon?.code ?? null,
      };

      if (paymentMethod === "CASH_ON_DELIVERY") {
        // COD skips PayHere entirely — the order is created as PROCESSING
        // with payment PENDING, and stock is reserved immediately.
        const codResult = await createCODOrder(orderInput);

        if (codResult.error || !codResult.orderId) {
          setError(codResult.error ?? "Something went wrong. Please try again.");
          setLoading(false);
          return;
        }

        clearCart();
        router.push(`/checkout/success?order=${codResult.orderId}&method=cod`);
        return;
      }

      const result = await createCheckoutOrder(orderInput);

      if (result.error || !result.total) {
        setError(result.error ?? "Something went wrong. Please try again.");
        setLoading(false);
        return;
      }

      // The hash route looks up the authoritative charge amount itself from
      // the Payment row — it doesn't accept one from the client.
      const hashRes = await fetch("/api/payhere/hash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: result.payhereOrderId,
        }),
      });
      const hashData = await hashRes.json().catch(() => null);

      if (!hashRes.ok || !hashData || hashData.error) {
        setError(
          hashData?.error ??
            `Could not start the payment (server error ${hashRes.status}). Please try again.`,
        );
        setLoading(false);
        return;
      }

      // The PayHere SDK comes from payhere.lk via a <script> tag; ad blockers
      // and flaky connections can stop it loading.
      // @ts-ignore
      if (typeof payhere === "undefined") {
        setError(
          "The PayHere payment window didn't load. Refresh the page, and if you use an ad blocker, turn it off for this site.",
        );
        setLoading(false);
        return;
      }

      // Trigger PayHere onsite checkout
      const payment = {
        sandbox: hashData.sandbox,
        merchant_id: hashData.merchantId,
        return_url: `${window.location.origin}/checkout/success`,
        cancel_url: `${window.location.origin}/checkout/cancel`,
        notify_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/payhere/notify`,
        order_id: result.payhereOrderId,
        items: items.map((i) => i.productName).join(", "),
        amount: hashData.amount,
        currency: hashData.currency,
        hash: hashData.hash,
        first_name: customer.firstName,
        last_name: customer.lastName,
        email: customer.email,
        phone: (shippingAddress as any).phone,
        address: (shippingAddress as any).addressLine1,
        city: (shippingAddress as any).city,
        country: "Sri Lanka",
      };

      // @ts-ignore — PayHere JS SDK is loaded via script tag
      payhere.startPayment(payment);

      // @ts-ignore
      payhere.onCompleted = function (orderId: string) {
        clearCart();
        router.push(`/checkout/success?order=${result.orderId}`);
      };

      // @ts-ignore
      payhere.onDismissed = function () {
        setLoading(false);
      };

      // @ts-ignore
      payhere.onError = function (error: string) {
        setError(`Payment error: ${error}`);
        setLoading(false);
      };
    } catch (err) {
      console.error("Checkout failed:", err);
      const detail = err instanceof Error ? err.message : String(err);
      // A page left open across a redeploy / dev-server restart can't reach
      // its server actions any more; a refresh fixes it.
      const stale = /server action|unexpected response/i.test(detail);
      setError(
        stale
          ? "This page is out of date. Please refresh and try again."
          : process.env.NODE_ENV !== "production"
            ? `Something went wrong: ${detail}`
            : "Something went wrong. Please try again.",
      );
      setLoading(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="text-muted-foreground text-sm">Your cart is empty.</p>
        <a
          href="/products"
          className="mt-6 inline-block bg-primary text-primary-foreground px-6 py-3 text-sm font-semibold rounded-lg"
        >
          Continue Shopping
        </a>
      </div>
    );
  }

  const sriLankaDistricts = [
    "Ampara",
    "Anuradhapura",
    "Badulla",
    "Batticaloa",
    "Colombo",
    "Galle",
    "Gampaha",
    "Hambantota",
    "Jaffna",
    "Kalutara",
    "Kandy",
    "Kegalle",
    "Kilinochchi",
    "Kurunegala",
    "Mannar",
    "Matale",
    "Matara",
    "Monaragala",
    "Mullaitivu",
    "Nuwara Eliya",
    "Polonnaruwa",
    "Puttalam",
    "Ratnapura",
    "Trincomalee",
    "Vavuniya",
  ];

  const sriLankaProvinces = [
    "Central",
    "Eastern",
    "North Central",
    "Northern",
    "North Western",
    "Sabaragamuwa",
    "Southern",
    "Uva",
    "Western",
  ];

  return (
    <div className="grid md:grid-cols-2 gap-12">
      {/* Left — Address */}
      <div>
        <h2
          className="text-lg text-foreground mb-6"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Shipping Address
        </h2>

        {savedAddresses.length > 0 && (
          <div className="space-y-3 mb-6">
            {savedAddresses.map((address) => (
              <label
                key={address.id}
                className={`flex items-start gap-3 border p-4 rounded-md cursor-pointer transition-colors ${
                  selectedAddressId === address.id && !useNewAddress
                    ? "border-primary"
                    : "border-border hover:border-muted-foreground"
                }`}
              >
                <input
                  type="radio"
                  name="address"
                  value={address.id}
                  checked={selectedAddressId === address.id && !useNewAddress}
                  onChange={() => {
                    setSelectedAddressId(address.id);
                    setUseNewAddress(false);
                  }}
                  className="mt-0.5 accent-primary"
                />
                <div className="text-sm">
                  <p className="font-medium text-foreground">
                    {address.fullName}
                    {address.isDefault && (
                      <span className="ml-2 text-xs text-muted-foreground">
                        Default
                      </span>
                    )}
                  </p>
                  <p className="text-muted-foreground mt-0.5">
                    {address.addressLine1}
                    {address.addressLine2 && `, ${address.addressLine2}`}
                  </p>
                  <p className="text-muted-foreground">
                    {address.city}, {address.district}
                  </p>
                  <p className="text-muted-foreground">{address.phone}</p>
                </div>
              </label>
            ))}

            <label
              className={`flex items-center gap-3 border p-4 rounded-md cursor-pointer transition-colors ${
                useNewAddress
                  ? "border-primary"
                  : "border-border hover:border-muted-foreground"
              }`}
            >
              <input
                type="radio"
                name="address"
                checked={useNewAddress}
                onChange={() => setUseNewAddress(true)}
                className="accent-primary"
              />
              <span className="text-sm text-foreground">
                Use a different address
              </span>
            </label>
          </div>
        )}

        {(useNewAddress || savedAddresses.length === 0) && (
          <div className="space-y-4">
            {[
              { key: "fullName", label: "Full Name", type: "text" },
              { key: "phone", label: "Phone", type: "text" },
              { key: "addressLine1", label: "Address Line 1", type: "text" },
              {
                key: "addressLine2",
                label: "Address Line 2 (optional)",
                type: "text",
              },
              { key: "city", label: "City", type: "text" },
              {
                key: "postalCode",
                label: "Postal Code (optional)",
                type: "text",
              },
            ].map((field) => (
              <div key={field.key} className="space-y-1.5">
                <label className="text-xs text-muted-foreground">
                  {field.label}
                </label>
                <input
                  type={field.type}
                  value={(newAddress as any)[field.key]}
                  onChange={(e) =>
                    setNewAddress((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }))
                  }
                  className="w-full border border-border px-3 py-2.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
                />
              </div>
            ))}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">
                  District
                </label>
                <select
                  value={newAddress.district}
                  onChange={(e) =>
                    setNewAddress((prev) => ({
                      ...prev,
                      district: e.target.value,
                    }))
                  }
                  className="w-full border border-border px-3 py-2.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none bg-card rounded-lg"
                >
                  <option value="">Select</option>
                  {sriLankaDistricts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">
                  Province
                </label>
                <select
                  value={newAddress.province}
                  onChange={(e) =>
                    setNewAddress((prev) => ({
                      ...prev,
                      province: e.target.value,
                    }))
                  }
                  className="w-full border border-border px-3 py-2.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none bg-card rounded-lg"
                >
                  <option value="">Select</option>
                  {sriLankaProvinces.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Right — Order Summary */}
      <div>
        <h2
          className="text-lg text-foreground mb-6"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Order Summary
        </h2>

        <div className="border border-border divide-y divide-border mb-6">
          {items.map((item) => (
            <div
              key={item.variantId}
              className="flex items-center justify-between p-4"
            >
              <div>
                <p className="text-sm font-medium text-foreground">
                  {item.productName}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {[item.size, item.colour].filter(Boolean).join(" / ")} · Qty{" "}
                  {item.quantity}
                </p>
              </div>
              <p className="text-sm text-foreground">
                {formatPrice(item.price * item.quantity)}
              </p>
            </div>
          ))}
        </div>

        {/* Promo Code */}
        <div className="mb-6">
          <h3 className="text-xs text-muted-foreground mb-3">
            Promo Code
          </h3>
          {appliedCoupon ? (
            <div className="flex items-center justify-between border border-primary px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground font-mono">
                  {appliedCoupon.code}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  −{formatPrice(appliedCoupon.discountAmount)} applied
                </p>
              </div>
              <button
                type="button"
                onClick={handleRemoveCoupon}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Remove
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Enter code"
                className="flex-1 border border-border px-3 py-2.5 text-sm uppercase focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                disabled={couponChecking || !couponInput.trim()}
                className="border border-primary px-5 py-2.5 text-sm font-medium text-foreground hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-50"
              >
                {couponChecking ? "Checking..." : "Apply"}
              </button>
            </div>
          )}
          {couponError && (
            <p className="mt-2 text-xs text-red-400">{couponError}</p>
          )}
        </div>

        <div className="space-y-2 text-sm mb-6">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span>{formatPrice(cartTotal)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Shipping</span>
            <span>{shippingFee === 0 ? "Free" : formatPrice(shippingFee)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-red-400">
              <span>Discount ({appliedCoupon?.code})</span>
              <span>−{formatPrice(discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between font-medium text-foreground border-t border-border pt-2">
            <span>Total</span>
            <span>{formatPrice(orderTotal)}</span>
          </div>
        </div>

        {/* Payment Method */}
        <div className="mb-6">
          <h3 className="text-xs text-muted-foreground mb-3">
            Payment Method
          </h3>
          <div className="space-y-3">
            {paymentOptions.map((option) => (
              <label
                key={option.method}
                className={`flex items-start gap-3 border p-4 rounded-md transition-colors ${
                  !option.available
                    ? "border-border cursor-not-allowed opacity-50"
                    : paymentMethod === option.method
                      ? "border-primary cursor-pointer"
                      : "border-border hover:border-muted-foreground cursor-pointer"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value={option.method}
                  checked={paymentMethod === option.method}
                  disabled={!option.available}
                  onChange={() => setPaymentMethod(option.method)}
                  className="mt-0.5 accent-primary"
                />
                <div className="text-sm">
                  <p className="font-medium text-foreground">{option.label}</p>
                  <p className="text-muted-foreground text-xs mt-0.5">
                    {option.description}
                  </p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {error && (
          <p className="mb-4 border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">
            {error}
          </p>
        )}

        <button
          onClick={handleCheckout}
          disabled={loading || !paymentMethod}
          className="w-full bg-primary text-primary-foreground py-4 text-sm font-semibold hover:bg-primary/85 transition-colors disabled:opacity-50 rounded-lg"
        >
          {loading
            ? "Processing..."
            : paymentMethod === "CASH_ON_DELIVERY"
              ? `Place Order · ${formatPrice(orderTotal)}`
              : `Pay ${formatPrice(orderTotal)}`}
        </button>

        <p className="mt-3 text-center text-xs text-muted-foreground">
          {paymentMethod === "CASH_ON_DELIVERY"
            ? "Have the exact amount ready for the courier."
            : "Secured by PayHere · Visa · Mastercard · eZ Cash"}
        </p>
      </div>
    </div>
  );
}
