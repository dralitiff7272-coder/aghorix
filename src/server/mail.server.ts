// Email goes out from the shop's own domain, orders@aghorixpk.com, through Resend (free plan;
// RESEND_API_KEY secret, aghorixpk.com verified at resend.com/domains), so it is signed by the
// domain and lands in the inbox. Replies go to the shop's Gmail. If Resend refuses a message
// (for example before the domain is verified), it is sent from Gmail over SMTP instead, using a
// Google app password. Without either, nothing is sent.
import { getEnv } from "./env.server";

/** The address customers see. */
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
  if (env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: `AG HORIX <${SHOP_FROM}>`,
          to: [recipient],
          subject,
          text,
          ...(html ? { html } : {}),
          ...(env.GMAIL_USER ? { reply_to: env.GMAIL_USER } : {}),
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) return;
      console.warn(
        `[mail] Resend refused (${res.status}), trying Gmail:`,
        (await res.text()).slice(0, 200),
      );
    } catch (err) {
      console.warn("[mail] Resend unreachable, trying Gmail:", (err as Error)?.message ?? err);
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
