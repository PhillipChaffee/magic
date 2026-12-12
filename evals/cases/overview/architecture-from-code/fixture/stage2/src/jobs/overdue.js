import { load } from "../store.js";
import { enqueue } from "../email/queue.js";

export function reminderFor(invoice, client) {
  return {
    to: client.email,
    subject: `Invoice ${invoice.id} is overdue`,
    text: `Hi ${client.name}, invoice ${invoice.id} for ${invoice.total} was due on ${invoice.dueAt.slice(0, 10)}.`,
  };
}

// Once a day: queue one reminder for each open invoice past its due date.
export function queueOverdueReminders(now = new Date()) {
  const db = load();
  let queued = 0;
  for (const invoice of db.invoices) {
    if (invoice.status !== "open" || new Date(invoice.dueAt) >= now) continue;
    const client = db.clients.find((c) => c.id === invoice.clientId);
    if (!client) continue;
    enqueue(reminderFor(invoice, client));
    queued += 1;
  }
  return queued;
}
