import { createHmac, timingSafeEqual } from "node:crypto";
import { markPaid } from "./invoices.js";

export function verified(raw, header = "", secret = process.env.STRIPE_WEBHOOK_SECRET ?? "") {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=")));
  const expected = createHmac("sha256", secret).update(`${parts.t}.${raw}`).digest("hex");
  const given = Buffer.from(parts.v1 ?? "");
  return given.length === expected.length && timingSafeEqual(given, Buffer.from(expected));
}

// Stripe calls this when a client pays. The route has already answered
// Stripe by the time this runs.
export function onStripeEvent(event) {
  if (event.type !== "checkout.session.completed") return;
  const invoiceId = Number(event.data.object.metadata.invoiceId);
  try {
    const invoice = markPaid(invoiceId);
    if (!invoice) throw new Error(`no invoice ${invoiceId}`);
    console.debug("stripe: invoice paid", invoiceId);
  } catch (err) {
    console.error("stripe: could not mark invoice paid", invoiceId, err);
  }
}
