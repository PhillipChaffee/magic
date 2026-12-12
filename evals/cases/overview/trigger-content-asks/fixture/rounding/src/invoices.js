import { load, save } from "./store.js";

// Add up in whole cents, line by line, so the total always matches the line
// amounts the client sees.
export function computeTotal(lines, taxRate) {
  const subtotalCents = lines.reduce(
    (sum, l) => sum + Math.round(l.quantity * l.unitPrice * 100),
    0,
  );
  const taxCents = Math.round(subtotalCents * taxRate);
  return (subtotalCents + taxCents) / 100;
}

export function listInvoices() {
  return load().invoices;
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
