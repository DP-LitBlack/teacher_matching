import { z } from "zod";
import { bindings, db, handle, identity, json, Problem, readBody, type BookingRow } from "@/lib/server";
import { paymentClient, reconcile } from "@/lib/checkout";
import { sessionDetails } from "@/lib/payments";

export const dynamic = "force-dynamic";

export const POST = handle(async (req) => {
  const user = await identity();
  const { id, action } = z
    .object({ id: z.string().uuid(), action: z.enum(["open", "verify", "expire"]) })
    .strict()
    .parse(await readBody(req));
  const stripe = paymentClient();
  const lookup = () =>
    db
      .prepare("SELECT * FROM reservations WHERE id=? AND student=?")
      .bind(id, user.userId)
      .first<BookingRow>();
  let row = await lookup();
  if (!row) throw new Problem(404, "Booking not found.");
  if (row.status === "paid") return json({ status: "paid" });
  if (row.status === "accepted" && action === "open") {
    const now = Date.now();
    if (row.starts <= now) throw new Problem(409, "This lesson has already started.");
    await db
      .prepare(
        "UPDATE reservations SET status='checkout',checkout_since=? WHERE id=? AND status='accepted'",
      )
      .bind(now, id)
      .run();
    row = await lookup();
  }
  if (!row || row.status !== "checkout" || !row.checkout_since)
    throw new Problem(409, "The lesson must be accepted before checkout.");
  if (row.checkout_id) {
    let session = await stripe.checkout.sessions.retrieve(row.checkout_id);
    if (action === "expire" && session.status === "open")
      session = await stripe.checkout.sessions.expire(session.id);
    const result = await reconcile(session);
    if (result === "unrelated")
      throw new Problem(409, "Please contact the site owner to verify this checkout.");
    if (result !== "pending" || action !== "open") return json({ status: result });
    if (!session.url || session.status !== "open")
      throw new Problem(409, "Payment is being processed. Please refresh shortly.");
    return json({ url: session.url });
  }
  // A failed or interrupted network response can safely retry the same attempt.
  // If no session was ever attached, its URL was never returned to a student.
  if (row.checkout_since < Date.now() - 25 * 60_000 || action === "expire") {
    await db
      .prepare(
        "UPDATE reservations SET status='accepted',checkout_since=NULL WHERE id=? AND status='checkout' AND checkout_id IS NULL AND checkout_since=?",
      )
      .bind(id, row.checkout_since)
      .run();
    return json({ status: "accepted" });
  }
  if (action !== "open") return json({ status: "checkout" });
  const details = sessionDetails(
    { ...row, checkout_since: row.checkout_since },
    bindings.BANDWISE_ORIGIN!,
  );
  const session = await stripe.checkout.sessions.create(details, {
    idempotencyKey: "bw-" + id + "-" + row.checkout_since,
  });
  if (!session.url) throw new Problem(502, "Checkout is unavailable right now. Try again shortly.");
  const saved = await db
    .prepare(
      "UPDATE reservations SET checkout_id=? WHERE id=? AND status='checkout' AND checkout_since=? AND (checkout_id IS NULL OR checkout_id=?)",
    )
    .bind(session.id, id, row.checkout_since, session.id)
    .run();
  if (!saved.meta.changes)
    throw new Problem(409, "The booking has changed. Refresh before trying again.");
  return json({ url: session.url });
});
