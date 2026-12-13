import { test } from "node:test";
import assert from "node:assert/strict";
import { Response } from "miniflare";
import Stripe from "stripe";
import { createFixture } from "./fixture.mjs";

test("a simulated Stripe checkout can expire, retry and settle exactly once on the built Worker", async (t) => {
  const order = crypto.randomUUID();
  const checkoutOrigin = "https://checkout.example.test";
  const secret = "local-fixture-signing-secret";
  const sessions = [];
  const created = [];
  const { mf, db } = await createFixture({
    bindings: {
      BANDWISE_ORIGIN: "https://app.example.test",
      STRIPE_SECRET_KEY: "fixture",
      STRIPE_WEBHOOK_SECRET: secret,
    },
    // Capture all Worker egress locally. Never contact a payment provider.
    outboundService: async (req) => {
      const url = new URL(req.url);
      if (url.origin !== "https://api.stripe.com") return new Response(null, { status: 403 });
      if (url.pathname === "/v1/checkout/sessions" && req.method === "POST") {
        const params = new URLSearchParams(await req.text());
        const session = {
          object: "checkout.session",
          id: "sample_session_" + sessions.length,
          client_reference_id: params.get("client_reference_id"),
          mode: params.get("mode"),
          currency: params.get("line_items[0][price_data][currency]"),
          amount_total:
            Number(params.get("line_items[0][price_data][unit_amount]")) *
            Number(params.get("line_items[0][quantity]")),
          status: "open",
          payment_status: "unpaid",
          url: checkoutOrigin + "/example",
          metadata: {
            attempt: params.get("metadata[attempt]"),
            reservation: params.get("metadata[reservation]"),
          },
        };
        created.push({ params, key: req.headers.get("Idempotency-Key") });
        sessions.push(session);
        return Response.json(session);
      }
      const session = sessions.find((s) => url.pathname.includes("/" + s.id));
      if (!session) return new Response(null, { status: 404 });
      if (url.pathname.endsWith("/expire")) session.status = "expired";
      return Response.json(session);
    },
  });
  t.after(() => mf.dispose());
  const teacherId = crypto.randomUUID();
  const now = Date.now();
  await db
    .prepare(
      "INSERT INTO teachers (id,owner,email,profile,status,submitted) VALUES (?,?,?,'{}','approved',?)",
    )
    .bind(teacherId, "teacher", "teacher@example.test", now)
    .run();
  await db
    .prepare(
      "INSERT INTO reservations (id,teacher,teacher_name,student,student_name,student_email,starts,status,rate,lessons,course,created) VALUES (?,?,'Ellie','student','Maya','student@example.test',?,'accepted',32,12,'Writing',?)",
    )
    .bind(order, teacherId, now + 86400000, now)
    .run();
  const request = (action) =>
    mf.dispatchFetch("http://127.0.0.1/api/checkout", {
      method: "POST",
      body: JSON.stringify({ id: order, action }),
      headers: {
        "content-type": "application/json",
        "oai-authenticated-user-id": "student",
        "oai-authenticated-user-email": "student@example.test",
      },
    });
  const get = () => db.prepare("SELECT * FROM reservations WHERE id=?").bind(order).first();
  const webhook = (session, valid = true) => {
    const payload = JSON.stringify({
      id: "evt_fixture",
      object: "event",
      type: "checkout.session.completed",
      data: { object: session },
    });
    const signature = Stripe.webhooks.generateTestHeaderString({
      payload,
      secret: valid ? secret : "different-secret",
    });
    return mf.dispatchFetch("http://127.0.0.1/api/stripe/webhook", {
      method: "POST",
      body: payload,
      headers: { "content-type": "application/json", "stripe-signature": signature },
    });
  };
  const first = await (await request("open")).json();
  assert.equal(first.url, checkoutOrigin + "/example");
  assert.equal((await get()).status, "checkout");
  assert.equal(
    created[0].params.get("success_url"),
    "https://app.example.test/?reservation=" + order + "#plan",
  );
  assert.equal(sessions[0].amount_total, 38400);
  assert.equal((await (await request("open")).json()).url, first.url);
  assert.equal(sessions.length, 1);
  await request("expire");
  assert.equal((await get()).status, "accepted");
  await request("open");
  assert.equal(sessions.length, 2);
  assert.notEqual(created[0].key, created[1].key);
  const completed = { ...sessions[1], status: "complete", payment_status: "paid" };
  assert.equal((await webhook(completed, false)).status, 400);
  await webhook({ ...completed, amount_total: 1 });
  assert.equal((await get()).status, "checkout");
  assert.equal((await webhook(completed)).status, 200);
  const paid = await get();
  assert.equal(paid.status, "paid");
  assert.ok(paid.confirmed);
  await webhook(completed);
  await request("open");
  assert.equal((await get()).confirmed, paid.confirmed);
  assert.equal(sessions.length, 2);
});
