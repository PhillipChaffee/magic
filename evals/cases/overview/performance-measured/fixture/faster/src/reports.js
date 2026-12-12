// Revenue per month for the dashboard chart: paid invoices only, grouped by
// client and by the month they were issued. One pass over the invoices.
export function monthlyRevenue(clients, invoices) {
  const known = new Set(clients.map((c) => c.id));
  const totals = new Map();
  for (const invoice of invoices) {
    if (invoice.status !== "paid" || !known.has(invoice.clientId)) continue;
    const key = `${invoice.clientId}|${invoice.issuedAt.slice(0, 7)}`;
    totals.set(key, (totals.get(key) ?? 0) + invoice.total);
  }
  const rows = [];
  for (const [key, total] of totals) {
    const [clientId, month] = key.split("|");
    rows.push({ clientId: Number(clientId), month, total: Math.round(total * 100) / 100 });
  }
  return rows.sort((a, b) => (a.month === b.month ? a.clientId - b.clientId : a.month < b.month ? -1 : 1));
}
