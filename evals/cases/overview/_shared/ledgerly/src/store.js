import { readFileSync, writeFileSync, existsSync } from "node:fs";

const FILE = process.env.LEDGERLY_DATA ?? "data.json";
let cache = null;

export function load() {
  if (cache) return cache;
  cache = existsSync(FILE)
    ? JSON.parse(readFileSync(FILE, "utf8"))
    : { clients: [], invoices: [] };
  return cache;
}

export function save() {
  writeFileSync(FILE, JSON.stringify(cache, null, 2));
}
