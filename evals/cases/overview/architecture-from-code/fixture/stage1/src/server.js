import { createServer } from "node:http";
import { listInvoices, createInvoice, markPaid } from "./invoices.js";
import { listClients, addClient } from "./clients.js";
import { load } from "./store.js";
import { allow } from "./ratelimit.js";
import { sendEmail } from "./email/send.js";
import { reminderFor, sendOverdueReminders } from "./jobs/overdue.js";

const DAY_MS = 24 * 60 * 60 * 1000;

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}

const server = createServer(async (req, res) => {
  const account = req.headers["x-account-id"] ?? "anonymous";
  if (!allow(account)) return send(res, 429, { error: "slow down" });

  const url = new URL(req.url, "http://localhost");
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
  const remind = url.pathname.match(/^\/invoices\/(\d+)\/remind$/);
  if (req.method === "POST" && remind) {
    const db = load();
    const invoice = db.invoices.find((i) => i.id === Number(remind[1]));
    const client = invoice && db.clients.find((c) => c.id === invoice.clientId);
    if (!client) return send(res, 404, { error: "not found" });
    await sendEmail(reminderFor(invoice, client));
    return send(res, 200, { sent: true });
  }
  if (req.method === "GET" && url.pathname === "/clients") {
    return send(res, 200, listClients());
  }
  if (req.method === "POST" && url.pathname === "/clients") {
    return send(res, 201, addClient(await readJson(req)));
  }
  send(res, 404, { error: "not found" });
});

setInterval(() => {
  sendOverdueReminders().catch((err) => console.error("reminders", err));
}, DAY_MS);

server.listen(process.env.PORT ?? 3000);
