/** One email to one recipient. Plain text for now (HTML can be added later without changing callers). */
export type EmailMessage = {
  to: string;
  subject: string;
  text: string;
};

/** A channel that sends email (console for development, Resend in production). */
export abstract class IEmailService {
  abstract send(message: EmailMessage): Promise<void>;
}
