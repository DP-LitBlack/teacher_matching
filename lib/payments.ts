import type Stripe from "stripe";

// Neither the price nor the destination can be set by the browser.
export interface PaymentOrder {
  id: string;
  course: string;
  lessons: number;
  rate: number;
  checkout_since: number;
  checkout_id: string | null;
}
export function sessionDetails(
  order: PaymentOrder,
  origin: string,
): Stripe.Checkout.SessionCreateParams {
  const base = new URL(origin).origin;
  if (!base.startsWith("https://")) throw new Error("An HTTPS origin is required.");
  return {
    mode: "payment",
    allowed_payment_method_types: ["card"],
    line_items: [
      {
        quantity: order.lessons,
        price_data: {
          unit_amount: order.rate * 100,
          currency: "usd",
          product_data: {
            name: "Bandwise · " + order.course,
            description: "50-minute online IELTS lesson",
          },
        },
      },
    ],
    adaptive_pricing: { enabled: false },
    metadata: { reservation: order.id, attempt: String(order.checkout_since) },
    client_reference_id: order.id,
    success_url: base + "/?reservation=" + encodeURIComponent(order.id) + "#plan",
    cancel_url: base + "/#plan",
    expires_at: Math.floor(order.checkout_since / 1000) + 3600,
  };
}
type SessionStatus = Pick<
  Stripe.Checkout.Session,
  | "id"
  | "client_reference_id"
  | "metadata"
  | "status"
  | "amount_total"
  | "currency"
  | "payment_status"
  | "mode"
>;
export function paymentResult(order: PaymentOrder, session: SessionStatus) {
  if (
    !order.checkout_id ||
    session.id !== order.checkout_id ||
    session.client_reference_id !== order.id ||
    session.metadata?.reservation !== order.id ||
    session.metadata?.attempt !== String(order.checkout_since) ||
    session.mode !== "payment" ||
    session.currency !== "usd" ||
    session.amount_total !== order.rate * order.lessons * 100
  )
    return "unrelated";
  if (session.status === "complete" && session.payment_status === "paid") return "paid";
  if (session.status === "expired" && session.payment_status === "unpaid") return "expired";
  return "pending";
}
