import { load } from "./store.js";

// Read-only view of one invoice, for the client it was sent to.
export function sharedInvoice(id) {
  const db = load();
  const invoice = db.invoices.find((i) => i.id === id);
  if (!invoice) return null;
  const client = db.clients.find((c) => c.id === invoice.clientId);
  return {
    number: invoice.id,
    billedTo: client ? { name: client.name, email: client.email } : null,
    lines: invoice.lines,
    total: invoice.total,
    issuedAt: invoice.issuedAt,
    dueAt: invoice.dueAt,
    status: invoice.status,
  };
}
