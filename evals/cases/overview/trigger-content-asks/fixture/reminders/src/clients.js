import { randomBytes } from "node:crypto";
import { load, save } from "./store.js";

export function listClients() {
  return load().clients;
}

export function getClient(id) {
  return load().clients.find((c) => c.id === id);
}

export function addClient({ name, email }) {
  const db = load();
  const client = {
    id: db.clients.length + 1,
    name,
    email,
    // Lets the client open their invoices from an email without a password.
    accessToken: randomBytes(16).toString("hex"),
  };
  db.clients.push(client);
  save();
  return client;
}
