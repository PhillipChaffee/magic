import { load, save } from "./store.js";

export function computeTotal(lines, taxRate) {
  const subtotal = lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
  return Math.round((subtotal + subtotal * taxRate) * 100) / 100;
}

export function listInvoices({ page = 1, limit = 20 } = {}) {
  const all = load().invoices;
  const first = (page - 1) * limit;
  const last = page * limit - 1;
  return {
    items: all.slice(first, last),
    page,
    pages: Math.ceil(all.length / limit),
  };
}

export function createInvoice({ clientId, lines, taxRate = 0, dueInDays = 14 }) {
  const db = load();
  const issued = new Date();
  const due = new Date(issued.getTime() + dueInDays * 86400000);
  const invoice = {
    id: db.invoices.length + 1,
    clientId,
    lines,
    total: computeTotal(lines, taxRate),
    issuedAt: issued.toISOString(),
    dueAt: due.toISOString(),
    status: "open",
  };
  db.invoices.push(invoice);
  save();
  return invoice;
}

export function markPaid(id) {
  const invoice = load().invoices.find((i) => i.id === id);
  if (!invoice) return null;
  invoice.status = "paid";
  save();
  return invoice;
}
