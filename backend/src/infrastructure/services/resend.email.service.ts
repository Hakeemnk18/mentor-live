import { injectable } from "tsyringe";
import type { EmailMessage, IEmailService } from "../../core/ports/email.service.interface.js";
import { env } from "../../config/env.js";

const RESEND_URL = "https://api.resend.com/emails";

/**
 * Sends email through Resend's HTTPS API. The only email channel.
 * Throws when Resend refuses the message; callers decide whether that matters
 * (the faculty review flows log it and keep the decision).
 */
@injectable()
export class ResendEmailService implements IEmailService {
  async send(message: EmailMessage): Promise<void> {
    if (!env.RESEND_API_KEY) throw new Error("RESEND_API_KEY is not set");
    if (!env.EMAIL_FROM) throw new Error("EMAIL_FROM is not set");

    const res = await fetch(RESEND_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [message.to],
        subject: message.subject,
        text: message.text,
      }),
    });

    if (!res.ok) {
      // the body is Resend's error text; the key is never logged
      const detail = await res.text().catch(() => "");
      throw new Error(`Resend responded ${res.status}: ${detail.slice(0, 300)}`);
    }
  }
}
