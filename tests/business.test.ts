import { test } from "node:test";
import assert from "node:assert/strict";
import { nextStatus, expiresAt, cutoff, responseLimit } from "../lib/reservations";
import { paymentResult, sessionDetails } from "../lib/payments";
import { day } from "../lib/schedule";

test("only a teacher accepts or declines and completed payments cannot be overwritten", () => {
  const now = Date.now();
  const later = now + day;
  assert.equal(nextStatus("requested", "accept", true, later, now), "accepted");
  assert.equal(nextStatus("requested", "accept", false, later, now), null);
  assert.equal(nextStatus("requested", "decline", false, later, now), null);
  assert.equal(nextStatus("requested", "decline", true, later, now), "declined");
  assert.equal(nextStatus("requested", "cancel", false, later, now), "cancelled");
  assert.equal(nextStatus("requested", "accept", true, now - 1, now), null);
  for (const asTeacher of [true, false]) {
    assert.equal(nextStatus("accepted", "cancel", asTeacher, later, now), "cancelled");
    for (const state of ["paid", "declined", "cancelled", "expired", "checkout"] as const) {
      for (const action of ["accept", "decline", "cancel"] as const)
        assert.equal(nextStatus(state, action, asTeacher, later, now), null);
    }
  }
  assert.equal(expiresAt(later, now), later - cutoff);
  assert.equal(expiresAt(now + 5 * day, now), now + responseLimit);
});

const order = {
  id: "sample-order",
  checkout_id: "session-1",
  checkout_since: 1_800_000_000_000,
  course: "Exam sprint",
  lessons: 6,
  rate: 32,
};
test("checkout uses a fixed origin, server prices and a unique payment attempt", () => {
  const details = sessionDetails(order, "https://app.example.test");
  assert.equal(details.mode, "payment");
  assert.equal(details.line_items?.[0].quantity, 6);
  assert.equal(details.line_items?.[0].price_data?.unit_amount, 3200);
  assert.equal(details.success_url, "https://app.example.test/?reservation=sample-order#plan");
  assert.equal(details.metadata?.attempt, String(order.checkout_since));
  assert.throws(() => sessionDetails(order, "http://example.test"));
});

test("only a matching and settled session marks a reservation as paid", () => {
  const session = {
    id: "session-1",
    metadata: { reservation: order.id, attempt: String(order.checkout_since) },
    client_reference_id: order.id,
    mode: "payment" as const,
    status: "complete" as const,
    currency: "usd",
    amount_total: 19200,
    payment_status: "paid" as const,
  };
  assert.equal(paymentResult(order, session), "paid");
  assert.equal(paymentResult(order, { ...session, payment_status: "unpaid" }), "pending");
  assert.equal(
    paymentResult(order, { ...session, status: "expired", payment_status: "unpaid" }),
    "expired",
  );
  for (const change of [
    { amount_total: 3200 },
    { currency: "eur" },
    { id: "old-session" },
    { client_reference_id: "other" },
    { metadata: null },
  ])
    assert.equal(paymentResult(order, { ...session, ...change }), "unrelated");
  assert.equal(paymentResult({ ...order, checkout_since: 2 }, session), "unrelated");
});
