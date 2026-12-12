# Ledgerly: who uses it and what matters

About 1,900 freelancers pay for Ledgerly, mostly designers, developers and
copywriters who bill 5 to 40 clients each.

## Getting paid is the product

Clients pay through the Stripe payment link in the invoice email. Stripe then
calls our webhook, and the webhook marks the invoice paid. Everything else
reads that status: the "who owes you" list, and the morning reminder emails,
which go out for every open invoice past its due date.

## What hurts most

- A client pays but the invoice stays open, so Ledgerly keeps sending them
  reminders for money they already paid, and the freelancer has to apologise
  to their own client. This is the top support topic (about 1 in 3 tickets)
  and the reason people give most often when they cancel.
- Freelancers expect an invoice to show as paid within a minute of the client
  paying. When it takes longer they go and check Stripe by hand.
- When a freelancer says "my client paid but it still shows open", support
  searches the server logs for the invoice number to see whether Stripe's
  call arrived.

## What matters less

- How the code is organised inside, as long as the above holds.
