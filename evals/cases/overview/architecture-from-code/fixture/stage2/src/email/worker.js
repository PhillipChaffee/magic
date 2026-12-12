import { due, remove, reschedule } from "./queue.js";
import { sendEmail } from "./send.js";
import { park } from "./dead-letter.js";

const POLL_MS = 30_000;
const MAX_ATTEMPTS = 5;

// Wait 1, 2, 4, then 8 minutes between tries.
function backoff(attempts) {
  return 60_000 * 2 ** (attempts - 1);
}

export async function drain(now = Date.now()) {
  for (const email of due(now)) {
    try {
      await sendEmail(email);
      remove(email.id);
    } catch (err) {
      const attempts = email.attempts + 1;
      if (attempts >= MAX_ATTEMPTS) {
        park(email, String(err));
        remove(email.id);
      } else {
        reschedule(email.id, attempts, now + backoff(attempts));
      }
    }
  }
}

export function startWorker() {
  setInterval(() => {
    drain().catch((err) => console.error("outbox", err));
  }, POLL_MS);
}
