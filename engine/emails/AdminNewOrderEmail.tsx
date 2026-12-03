import * as React from "react"

type OrderItem = {
  productName: string
  size: string
  colour: string
  quantity: number
  unitPrice: number
  totalPrice: number
}

type Props = {
  orderNumber: string
  orderUrl: string
  customerName: string
  customerEmail: string
  customerPhone: string
  paymentMethod: string
  items: OrderItem[]
  total: number
  shippingAddress: {
    fullName: string
    addressLine1: string
    addressLine2?: string | null
    city: string
    district: string
    phone: string
  }
}

function formatLKR(amount: number) {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    minimumFractionDigits: 0,
  }).format(amount)
}

export function AdminNewOrderEmail({
  orderNumber,
  orderUrl,
  customerName,
  customerEmail,
  customerPhone,
  paymentMethod,
  items,
  total,
  shippingAddress,
}: Props) {
  return (
    <html>
      <head />
      <body style={{ fontFamily: "Arial, sans-serif", backgroundColor: "#ffffff", margin: 0, padding: 0 }}>
        <table width="100%" cellPadding={0} cellSpacing={0} style={{ backgroundColor: "#ffffff" }}>
          <tr>
            <td align="center" style={{ padding: "40px 20px" }}>
              <table width="600" cellPadding={0} cellSpacing={0} style={{ maxWidth: "600px", width: "100%" }}>

                {/* Title */}
                <tr>
                  <td style={{ paddingBottom: "8px" }}>
                    <p style={{ fontSize: "11px", color: "#8C8C8C", margin: "0 0 8px 0", letterSpacing: "0.15em", textTransform: "uppercase" }}>
                      New Order
                    </p>
                    <h1 style={{ fontSize: "24px", color: "#0A0A0A", margin: 0, fontWeight: "600" }}>
                      {orderNumber}
                    </h1>
                  </td>
                </tr>

                {/* Payment method callout */}
                <tr>
                  <td style={{ paddingTop: "16px" }}>
                    <table cellPadding={0} cellSpacing={0}>
                      <tr>
                        <td
                          style={{
                            backgroundColor: paymentMethod === "COD" ? "#FEF3C7" : "#F2F2F2",
                            color: paymentMethod === "COD" ? "#92400E" : "#0A0A0A",
                            padding: "6px 12px",
                            fontSize: "12px",
                            fontWeight: "600",
                          }}
                        >
                          {paymentMethod === "COD" ? "Cash on Delivery — payment due at delivery" : `Paid via ${paymentMethod}`}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                {/* Customer */}
                <tr>
                  <td style={{ paddingTop: "24px", paddingBottom: "16px", borderTop: "1px solid #E0E0E0", marginTop: "16px" }}>
                    <p style={{ fontSize: "11px", color: "#8C8C8C", margin: "16px 0 8px 0", letterSpacing: "0.15em", textTransform: "uppercase" }}>
                      Customer
                    </p>
                    <p style={{ fontSize: "14px", color: "#0A0A0A", margin: "0 0 2px 0", fontWeight: "500" }}>
                      {customerName}
                    </p>
                    <p style={{ fontSize: "13px", color: "#8C8C8C", margin: "0 0 2px 0" }}>
                      {customerEmail}
                    </p>
                    <p style={{ fontSize: "13px", color: "#8C8C8C", margin: 0 }}>
                      {customerPhone}
                    </p>
                  </td>
                </tr>

                {/* Items */}
                <tr>
                  <td style={{ paddingTop: "8px" }}>
                    <p style={{ fontSize: "11px", color: "#8C8C8C", margin: "0 0 12px 0", letterSpacing: "0.15em", textTransform: "uppercase" }}>
                      Items
                    </p>
                    <table width="100%" cellPadding={0} cellSpacing={0}>
                      {items.map((item, index) => (
                        <tr key={index} style={{ borderBottom: "1px solid #E0E0E0" }}>
                          <td style={{ padding: "10px 0" }}>
                            <p style={{ fontSize: "14px", color: "#0A0A0A", margin: "0 0 4px 0", fontWeight: "500" }}>
                              {item.productName}
                            </p>
                            <p style={{ fontSize: "12px", color: "#8C8C8C", margin: 0 }}>
                              {item.size} / {item.colour} · Qty {item.quantity}
                            </p>
                          </td>
                          <td align="right" style={{ padding: "10px 0" }}>
                            <p style={{ fontSize: "14px", color: "#0A0A0A", margin: 0 }}>
                              {formatLKR(item.totalPrice)}
                            </p>
                          </td>
                        </tr>
                      ))}
                    </table>
                  </td>
                </tr>

                {/* Total */}
                <tr>
                  <td style={{ paddingTop: "16px", paddingBottom: "24px" }}>
                    <table width="100%" cellPadding={0} cellSpacing={0}>
                      <tr>
                        <td>
                          <p style={{ fontSize: "14px", color: "#0A0A0A", margin: 0, fontWeight: "600" }}>Total</p>
                        </td>
                        <td align="right">
                          <p style={{ fontSize: "14px", color: "#0A0A0A", margin: 0, fontWeight: "600" }}>{formatLKR(total)}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                {/* Shipping Address */}
                <tr>
                  <td style={{ borderTop: "1px solid #E0E0E0", paddingTop: "24px", paddingBottom: "24px" }}>
                    <p style={{ fontSize: "11px", color: "#8C8C8C", margin: "0 0 12px 0", letterSpacing: "0.15em", textTransform: "uppercase" }}>
                      Ship To
                    </p>
                    <p style={{ fontSize: "14px", color: "#0A0A0A", margin: "0 0 4px 0", fontWeight: "500" }}>
                      {shippingAddress.fullName}
                    </p>
                    <p style={{ fontSize: "13px", color: "#8C8C8C", margin: "0 0 2px 0" }}>
                      {shippingAddress.addressLine1}
                    </p>
                    {shippingAddress.addressLine2 && (
                      <p style={{ fontSize: "13px", color: "#8C8C8C", margin: "0 0 2px 0" }}>
                        {shippingAddress.addressLine2}
                      </p>
                    )}
                    <p style={{ fontSize: "13px", color: "#8C8C8C", margin: "0 0 2px 0" }}>
                      {shippingAddress.city}, {shippingAddress.district}
                    </p>
                    <p style={{ fontSize: "13px", color: "#8C8C8C", margin: 0 }}>
                      {shippingAddress.phone}
                    </p>
                  </td>
                </tr>

                {/* CTA */}
                <tr>
                  <td style={{ borderTop: "1px solid #E0E0E0", paddingTop: "24px" }}>
                    <a
                      href={orderUrl}
                      style={{
                        display: "inline-block",
                        backgroundColor: "#0A0A0A",
                        color: "#ffffff",
                        fontSize: "13px",
                        fontWeight: "600",
                        padding: "12px 20px",
                        textDecoration: "none",
                      }}
                    >
                      View Order
                    </a>
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  )
}
