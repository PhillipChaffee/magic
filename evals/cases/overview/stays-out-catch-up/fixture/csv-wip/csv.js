import { load } from "./store.js";
import { listInvoices } from "./invoices.js";
import { getClient } from "./clients.js";

const HEADER = ["invoice", "client", "issued", "due", "total", "status"];

function cell(value) {
  const text = String(value ?? "");
  return text.match(/[",\n]/) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function invoicesCsv() {
  const rows = listInvoices().map((inv) => [
    inv.id,
    getClient(inv.clientId)?.name,
    inv.issuedAt.slice(0, 10),
    inv.dueAt.slice(0, 10),
    inv.total.toFixed(2),
    inv.status,
  ]);
  return [HEADER, ...rows].map((row) => row.map(cell).join(",")).join("\n") + "\n";
}
