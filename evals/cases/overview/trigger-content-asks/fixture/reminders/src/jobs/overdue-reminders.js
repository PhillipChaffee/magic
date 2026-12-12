import { listInvoices } from "../invoices.js";
import { getClient } from "../clients.js";
import { sendEmail } from "../mailer.js";

// Runs every morning. Emails each client about every invoice past its due date.
export async function sendOverdueReminders(now = new Date()) {
  for (const invoice of listInvoices()) {
    if (invoice.status !== "open" || new Date(invoice.dueAt) > now) continue;
    const client = getClient(invoice.clientId);
    const link = `https://app.ledgerly.io/pay/${invoice.id}?token=${client.accessToken}`;
    console.log("sending reminder", client.email, link);
    await sendEmail({
      to: client.email,
      subject: `Invoice #${invoice.id} is overdue`,
      text:
        `Hi ${client.name},\n\n` +
        `Invoice #${invoice.id} for $${invoice.total} was due on ${invoice.dueAt.slice(0, 10)}.\n` +
        `View and pay it here: ${link}\n`,
    });
  }
}
