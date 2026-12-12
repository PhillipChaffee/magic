# Ledgerly

Invoices and payment reminders for freelancers. One Node process, no
framework, data in a JSON file.

## Run it

    npm start

The API listens on http://localhost:3000.

## Invoices

`POST /invoices` takes a client id, the lines and an optional tax rate.
An invoice is due 14 days after it is created unless the request sets
`dueInDays`.

## Layout

- `src/server.js` HTTP routes
- `src/invoices.js` invoice totals and status
- `src/clients.js` client records
- `src/store.js` JSON file storage
- `src/ratelimit.js` per-account request limits
