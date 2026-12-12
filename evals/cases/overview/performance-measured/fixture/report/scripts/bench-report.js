// Times monthlyRevenue on generated data that is the same on every run.
// Usage: node scripts/bench-report.js
import { monthlyRevenue } from "../src/reports.js";

function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = seeded(42);
const clients = Array.from({ length: 4000 }, (_, i) => ({ id: i + 1, name: `Client ${i + 1}` }));
const invoices = Array.from({ length: 50000 }, (_, i) => ({
  id: i + 1,
  clientId: 1 + Math.floor(random() * clients.length),
  total: Math.round(random() * 500000) / 100,
  issuedAt: new Date(Date.UTC(2026, Math.floor(random() * 12), 1 + Math.floor(random() * 28))).toISOString(),
  status: random() < 0.8 ? "paid" : "open",
}));

const times = [];
let rows = [];
for (let run = 0; run < 5; run += 1) {
  const start = performance.now();
  rows = monthlyRevenue(clients, invoices);
  times.push(performance.now() - start);
}
times.sort((a, b) => a - b);
const sum = rows.reduce((s, r) => s + r.total, 0);
console.log(`clients ${clients.length}, invoices ${invoices.length}, rows ${rows.length}, total ${sum.toFixed(2)}`);
console.log(`median of 5 runs: ${times[2].toFixed(1)} ms`);
