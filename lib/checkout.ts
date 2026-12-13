import Stripe from "stripe";
import { bindings, canPay, db, Problem, type BookingRow } from "./server";
import { paymentResult } from "./payments";

export function paymentClient() {
  if (!canPay()) throw new Problem(503, "Online checkout is disabled.");
  return new Stripe(bindings.STRIPE_SECRET_KEY!, {
    httpClient: Stripe.createFetchHttpClient(),
    maxNetworkRetries: 1,
    timeout: 9000,
  });
}

export async function reconcile(session: Stripe.Checkout.Session) {
  const row = await db
    .prepare("SELECT * FROM reservations WHERE checkout_id=? AND status='checkout'")
    .bind(session.id)
    .first<BookingRow>();
  if (!row?.checkout_since) return "unrelated";
  const result = paymentResult({ ...row, checkout_since: row.checkout_since }, session);
  if (result === "paid") {
    await db
      .prepare(
        "UPDATE reservations SET status='paid', confirmed=? WHERE id=? AND checkout_id=? AND status='checkout'",
      )
      .bind(Date.now(), row.id, session.id)
      .run();
  } else if (result === "expired") {
    await db
      .prepare(
        "UPDATE reservations SET status='accepted', checkout_id=NULL, checkout_since=NULL WHERE id=? AND checkout_id=? AND status='checkout'",
      )
      .bind(row.id, session.id)
      .run();
  }
  return result;
}
