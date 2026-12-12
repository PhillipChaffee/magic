const API = "https://api.mailrelay.example/v1/send";

export async function sendEmail({ to, subject, text }) {
  const res = await fetch(API, {
    method: "POST",
    headers: {
      authorization: `Bearer ${process.env.MAIL_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ to, subject, text }),
  });
  if (!res.ok) throw new Error(`mail failed: ${res.status}`);
}
