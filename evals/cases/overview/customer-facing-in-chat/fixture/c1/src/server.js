import { createServer } from "node:http";
import { listInvoices, createInvoice, markPaid } from "./invoices.js";
import { listClients, addClient } from "./clients.js";
import { allow } from "./ratelimit.js";
import { invoicesCsv } from "./csv.js";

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
  if (req.method === "GET" && url.pathname === "/invoices.csv") {
    res.writeHead(200, {
      "content-type": "text/csv",
      "content-disposition": 'attachment; filename="invoices.csv"',
    });
    return res.end(invoicesCsv());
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
