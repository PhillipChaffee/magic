import { readDb, writeDb } from "./store.js";

export function computeTotal(lines, taxRate) {
  const subtotal = lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
  return Math.round((subtotal + subtotal * taxRate) * 100) / 100;
}

export function listInvoices() {
  return readDb().invoices;
}

// Count the days from the issue date as the freelancer sees it on their
// calendar, not from the date in UTC.
function dueDate(issued, dueInDays, timeZone) {
  const local = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(issued);
  const due = new Date(`${local}T23:59:59Z`);
  due.setUTCDate(due.getUTCDate() + dueInDays);
  return due.toISOString();
}

export function createInvoice({ clientId, lines, taxRate = 0, dueInDays = 14, timeZone = "UTC" }) {
  const db = readDb();
  const issued = new Date();
  const invoice = {
    id: db.invoices.length + 1,
    clientId,
    lines,
    total: computeTotal(lines, taxRate),
    issuedAt: issued.toISOString(),
    dueAt: dueDate(issued, dueInDays, timeZone),
    status: "open",
  };
  db.invoices.push(invoice);
  writeDb();
  return invoice;
}

export function markPaid(id) {
  const invoice = readDb().invoices.find((i) => i.id === id);
  if (!invoice) return null;
  invoice.status = "paid";
  writeDb();
  return invoice;
}
