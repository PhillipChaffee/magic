# Ledgerly

Invoices and payment reminders for freelancers. One Node process, no
framework, data in a JSON file.

## Run it

    MAILGUN_KEY=... npm start

The API listens on http://localhost:3000.

## Reminders

`POST /invoices/:id/remind` emails the client straight away through
`src/email/send.js`, and every morning each overdue invoice gets the same
email. If Mailgun is down the request fails and you can try again.

## Layout

- `src/server.js` HTTP routes and the daily reminder timer
- `src/invoices.js` invoice totals and status
- `src/clients.js` client records
- `src/email/send.js` sends one email through Mailgun
- `src/jobs/overdue.js` finds overdue invoices and emails their clients
- `src/store.js` JSON file storage
- `src/ratelimit.js` per-account request limits
