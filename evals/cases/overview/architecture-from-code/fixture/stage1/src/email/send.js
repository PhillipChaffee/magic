// Sends one email through Mailgun's HTTP API.
const API = "https://api.mailgun.net/v3/mg.ledgerly.app/messages";

export async function sendEmail({ to, subject, text }) {
  const auth = Buffer.from(`api:${process.env.MAILGUN_KEY}`).toString("base64");
  const res = await fetch(API, {
    method: "POST",
    headers: { authorization: `Basic ${auth}` },
    body: new URLSearchParams({
      from: "Ledgerly <billing@ledgerly.app>",
      to,
      subject,
      text,
    }),
  });
  if (!res.ok) throw new Error(`Mailgun answered ${res.status}`);
}
