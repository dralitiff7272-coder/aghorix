// Email sent from the shop's own Gmail account over SMTP, using a Google app password
// (Google account → Security → 2-Step Verification → App passwords). Gmail allows about 500
// messages a day. Without GMAIL_USER and GMAIL_APP_PASSWORD, nothing is sent.

import { getEnv } from "./env.server";

/** Sends a plain-text email; `to` defaults to the order alert address. */
export async function sendMail(subject: string, text: string, to?: string): Promise<void> {
  const env = await getEnv();
  if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD) return;
  if (import.meta.env.DEV) {
    console.info(
      `[mail] (dev, not sent) to ${to ?? env.ORDER_ALERT_TO ?? env.GMAIL_USER}: ${subject}`,
    );
    return;
  }
  // Loaded only on Workers: it opens the SMTP connection through cloudflare:sockets.
  const { WorkerMailer } = await import("worker-mailer");
  await WorkerMailer.send(
    {
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      credentials: { username: env.GMAIL_USER, password: env.GMAIL_APP_PASSWORD },
      authType: "plain",
      socketTimeoutMs: 8000,
      responseTimeoutMs: 8000,
    },
    {
      from: { name: "AG HORIX", email: env.GMAIL_USER },
      to: to || env.ORDER_ALERT_TO || env.GMAIL_USER,
      subject,
      text,
    },
  );
}
