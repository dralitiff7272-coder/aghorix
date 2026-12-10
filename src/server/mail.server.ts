// Email goes out from the shop's own domain, orders@aghorixpk.com, through Cloudflare Email
// Service (the EMAIL binding; SPF, DKIM and DMARC are set on aghorixpk.com), so it lands in the
// inbox instead of spam. Replies go to the shop's Gmail. If Cloudflare refuses a message (for
// example a recipient the plan does not allow yet), it is sent from Gmail over SMTP instead,
// using a Google app password. Without either, nothing is sent.

import { getEnv } from "./env.server";

/** The address customers see; aghorixpk.com is onboarded in Cloudflare Email Service. */
const SHOP_FROM = "orders@aghorixpk.com";

/** Sends an email (plain text, plus an HTML version when given); `to` defaults to the order alert address. */
export async function sendMail(
  subject: string,
  text: string,
  to?: string,
  html?: string,
): Promise<void> {
  const env = await getEnv();
  if (import.meta.env.DEV) {
    // Nothing is sent from a local copy: each email is saved to .wrangler/dev/mail to look at.
    console.info(`[mail] (dev, not sent) to ${to ?? env.ORDER_ALERT_TO ?? "owner"}: ${subject}`);
    const fs = await import("node:fs");
    const dir = ".wrangler/dev/mail";
    fs.mkdirSync(dir, { recursive: true });
    const name = `${Date.now()}-${subject.replace(/[^\w-]+/g, "-").slice(0, 60)}`;
    fs.writeFileSync(`${dir}/${name}.${html ? "html" : "txt"}`, html ?? text);
    return;
  }
  const recipient = to || env.ORDER_ALERT_TO || env.GMAIL_USER || "";
  if (!recipient) return;
  if (env.EMAIL) {
    try {
      await env.EMAIL.send({
        from: { email: SHOP_FROM, name: "AG HORIX" },
        to: recipient,
        subject,
        text,
        ...(html ? { html } : {}),
        ...(env.GMAIL_USER ? { replyTo: env.GMAIL_USER } : {}),
      });
      return;
    } catch (err) {
      console.warn(
        "[mail] Cloudflare Email refused, trying Gmail:",
        (err as Error)?.message ?? err,
      );
    }
  }
  if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD) return;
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
      to: recipient,
      subject,
      text,
      ...(html ? { html } : {}),
    },
  );
}
