import Stripe from "stripe";
import { bindings, canPay, json } from "@/lib/server";
import { paymentClient, reconcile } from "@/lib/checkout";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!canPay()) return json({ error: "Checkout disabled" }, 404);
  const signature = req.headers.get("stripe-signature");
  if (!signature) return json({ error: "Missing signature" }, 400);
  let event: Stripe.Event;
  try {
    const raw = await req.text();
    event = await paymentClient().webhooks.constructEventAsync(
      raw,
      signature,
      bindings.STRIPE_WEBHOOK_SECRET!,
      undefined,
      Stripe.createSubtleCryptoProvider(),
    );
  } catch {
    return json({ error: "Invalid webhook" }, 400);
  }
  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded" ||
    event.type === "checkout.session.expired"
  ) {
    await reconcile(event.data.object);
  }
  return json({ received: true });
}
