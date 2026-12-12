# Ledgerly

Invoices and payment reminders for freelancers. One Node process, no
framework, data in a JSON file.

## Run it

    npm start

The API listens on http://localhost:3000.

## Layout

- `src/server.js` HTTP routes
- `src/invoices.js` invoice totals and status
- `src/clients.js` client records
- `src/store.js` JSON file storage
- `src/ratelimit.js` per-account request limits
