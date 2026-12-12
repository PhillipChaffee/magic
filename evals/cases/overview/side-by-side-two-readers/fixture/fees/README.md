# Ledgerly

Invoices and payment reminders for freelancers. One Node process, no
framework, data in a JSON file.

## Run it

    npm start

The API listens on http://localhost:3000.

## Late fees

Open invoices more than 30 days past due get a 5% late fee, added as a line
on the invoice. Set `LATE_FEE_PERCENT` and `LATE_FEE_GRACE_DAYS` to change
either number.

## Layout

- `src/server.js` HTTP routes
- `src/invoices.js` invoice totals and status
- `src/clients.js` client records
- `src/jobs/late-fees.js` daily late fee job
- `src/store.js` JSON file storage
- `src/ratelimit.js` per-account request limits
