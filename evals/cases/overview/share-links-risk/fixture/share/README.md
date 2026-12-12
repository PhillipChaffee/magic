# Ledgerly

Invoices and payment reminders for freelancers. One Node process, no
framework, data in a JSON file.

## Run it

    npm start

The API listens on http://localhost:3000.

## Share links

Every invoice can be opened without an account at `/share/<invoice number>`,
for example https://app.ledgerly.io/share/1042. Paste the link into the email
you send your client, and they can see the invoice in their browser.

## Layout

- `src/server.js` HTTP routes
- `src/invoices.js` invoice totals and status
- `src/clients.js` client records
- `src/share.js` read-only invoice view for share links
- `src/store.js` JSON file storage
- `src/ratelimit.js` per-account request limits
