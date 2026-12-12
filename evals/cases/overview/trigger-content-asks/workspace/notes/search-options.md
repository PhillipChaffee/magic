# Invoice search: what we found

Asked for by support after the October survey. "I can't find old invoices" was
the third most common complaint (41 of 212 answers).

## Options looked at

| Option | Setup | Query time, 50k invoices, laptop | Cost | Notes |
|---|---|---|---|---|
| Filter in memory (today's JSON store) | none | 120 ms | $0 | fine below about 20k invoices per account |
| SQLite FTS5 | move the store to SQLite | 4 ms | $0 | needs the store migration we keep postponing |
| Meilisearch, hosted | new service and a sync job | 9 ms plus network | about $30/month | typo tolerance, but invoice data leaves our servers |

## Findings

- 96% of accounts have fewer than 2,000 invoices. The largest has 18,400.
- Most searches in the support tickets are by client name or invoice number,
  not by line-item text.
- Typo tolerance came up in 3 of the 41 complaints.
- Moving to SQLite would also fix the "data.json got corrupted" incidents (two
  this year).

## Not checked

- How FTS5 handles non-English client names.
- Meilisearch's data processing terms for EU customers.
