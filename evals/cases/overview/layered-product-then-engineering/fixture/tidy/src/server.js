import { createServer } from "node:http";
import { listInvoices, createInvoice, markPaid } from "./invoices.js";
import { listClients, addClient } from "./clients.js";
import { verified, onStripeEvent } from "./webhooks.js";
import { allow } from "./ratelimit.js";

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  return raw;
}

async function readJson(req) {
  const raw = await readBody(req);
  return raw ? JSON.parse(raw) : {};
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");

  // Stripe has no account id, so its calls skip the per-account limit.
  if (req.method === "POST" && url.pathname === "/webhooks/stripe") {
    const raw = await readBody(req);
    if (!verified(raw, req.headers["stripe-signature"])) {
      return send(res, 400, { error: "bad signature" });
    }
    // Answer first so a slow disk write never makes Stripe time out.
    const event = JSON.parse(raw);
    send(res, 200, {});
    setImmediate(() => onStripeEvent(event));
    return;
  }

  const account = req.headers["x-account-id"] ?? "anonymous";
  if (!allow(account)) return send(res, 429, { error: "slow down" });

  if (req.method === "GET" && url.pathname === "/invoices") {
    return send(res, 200, listInvoices());
  }
  if (req.method === "POST" && url.pathname === "/invoices") {
    return send(res, 201, createInvoice(await readJson(req)));
  }
  const paid = url.pathname.match(/^\/invoices\/(\d+)\/paid$/);
  if (req.method === "POST" && paid) {
    return send(res, 200, markPaid(Number(paid[1])));
  }
  if (req.method === "GET" && url.pathname === "/clients") {
    return send(res, 200, listClients());
  }
  if (req.method === "POST" && url.pathname === "/clients") {
    return send(res, 201, addClient(await readJson(req)));
  }
  send(res, 404, { error: "not found" });
});

server.listen(process.env.PORT ?? 3000);
