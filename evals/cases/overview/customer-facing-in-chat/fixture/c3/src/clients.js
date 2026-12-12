import { readDb, writeDb } from "./store.js";

export function listClients() {
  return readDb().clients;
}

export function getClient(id) {
  return readDb().clients.find((c) => c.id === id);
}

export function addClient({ name, email }) {
  const db = readDb();
  const client = { id: db.clients.length + 1, name, email };
  db.clients.push(client);
  writeDb();
  return client;
}
