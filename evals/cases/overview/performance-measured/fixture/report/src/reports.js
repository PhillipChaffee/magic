// Revenue per month for the dashboard chart: paid invoices only, grouped by
// client and by the month they were issued.
export function monthlyRevenue(clients, invoices) {
  const rows = [];
  for (const client of clients) {
    const months = {};
    for (const invoice of invoices) {
      if (invoice.clientId !== client.id || invoice.status !== "paid") continue;
      const month = invoice.issuedAt.slice(0, 7);
      months[month] = (months[month] ?? 0) + invoice.total;
    }
    for (const [month, total] of Object.entries(months)) {
      rows.push({ clientId: client.id, month, total: Math.round(total * 100) / 100 });
    }
  }
  return rows.sort((a, b) => (a.month === b.month ? a.clientId - b.clientId : a.month < b.month ? -1 : 1));
}
