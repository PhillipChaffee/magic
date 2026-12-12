import { load, save } from "../store.js";

const LATE_FEE_PERCENT = Number(process.env.LATE_FEE_PERCENT ?? 5);
const GRACE_DAYS = Number(process.env.LATE_FEE_GRACE_DAYS ?? 30);
const DAY_MS = 24 * 60 * 60 * 1000;

// Adds a late fee line to open invoices more than GRACE_DAYS past due.
export function applyLateFees(now = new Date()) {
  const db = load();
  let charged = 0;
  for (const invoice of db.invoices) {
    if (invoice.status !== "open") continue;
    const daysLate = (now - new Date(invoice.dueAt)) / DAY_MS;
    if (daysLate <= GRACE_DAYS) continue;
    const fee = Math.round(invoice.total * LATE_FEE_PERCENT) / 100;
    invoice.lines.push({ description: "Late fee", quantity: 1, unitPrice: fee });
    invoice.total = Math.round((invoice.total + fee) * 100) / 100;
    charged += 1;
  }
  save();
  return charged;
}
