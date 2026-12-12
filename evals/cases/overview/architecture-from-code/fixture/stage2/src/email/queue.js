import { readFileSync, writeFileSync, existsSync } from "node:fs";

// Outgoing emails wait here until the worker sends them. Kept in a file so
// a restart does not lose them.
const FILE = process.env.LEDGERLY_OUTBOX ?? "outbox.json";

function read() {
  return existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : [];
}

function write(items) {
  writeFileSync(FILE, JSON.stringify(items, null, 2));
}

export function enqueue(email) {
  const items = read();
  const id = items.reduce((max, e) => Math.max(max, e.id), 0) + 1;
  items.push({ id, ...email, attempts: 0, nextTryAt: Date.now() });
  write(items);
  return id;
}

export function due(now = Date.now()) {
  return read().filter((e) => e.nextTryAt <= now);
}

export function remove(id) {
  write(read().filter((e) => e.id !== id));
}

export function reschedule(id, attempts, nextTryAt) {
  write(read().map((e) => (e.id === id ? { ...e, attempts, nextTryAt } : e)));
}
