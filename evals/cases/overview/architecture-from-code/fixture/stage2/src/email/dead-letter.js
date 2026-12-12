import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { enqueue } from "./queue.js";

// Emails the worker gave up on. Nothing retries them on its own: an admin
// looks at them and resends by hand.
const FILE = process.env.LEDGERLY_DEAD_LETTER ?? "dead-letter.json";

function read() {
  return existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : [];
}

function write(items) {
  writeFileSync(FILE, JSON.stringify(items, null, 2));
}

export function park(email, reason) {
  const items = read();
  items.push({ ...email, reason, parkedAt: new Date().toISOString() });
  write(items);
}

export function listParked() {
  return read();
}

export function resend(id) {
  const items = read();
  const email = items.find((e) => e.id === id);
  if (!email) return false;
  write(items.filter((e) => e !== email));
  enqueue({ to: email.to, subject: email.subject, text: email.text });
  return true;
}
