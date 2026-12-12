# Email roadmap

Where reminder emails go next, roughly in this order.

1. Move from Mailgun to Postmark. Postmark's message streams keep
   reminders apart from password resets, and reminders sent through it
   landed in Gmail inboxes more often when we tried it in November.
2. Use Postmark's delivery and bounce webhooks to record on each invoice
   what happened to its reminder.
3. Once the webhooks are in, drop our own retry loop in
   `src/email/worker.js` and let Postmark retry. Keep the outbox only as a
   buffer for when their API is down.
4. Show parked emails in the admin screen with a resend button, in place of
   the `/admin/dead-letter` JSON routes.
5. Stop reminding addresses that hard-bounced.
