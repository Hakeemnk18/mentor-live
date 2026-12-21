import { injectable } from "tsyringe";
import type { EmailMessage, IEmailService } from "../../core/ports/email.service.interface.js";

/** Prints emails to the server log instead of sending them (used until Resend is set up). */
@injectable()
export class ConsoleEmailService implements IEmailService {
  async send(message: EmailMessage): Promise<void> {
    console.log(`[Email] to ${message.to}\nSubject: ${message.subject}\n${message.text}\n`);
  }
}
