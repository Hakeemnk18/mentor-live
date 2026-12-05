import { injectable } from "tsyringe";
import { twilioClient } from "../../config/twilio.js";
import type {
  INotificationService,
  NotificationMessage,
} from "../../core/ports/notification.service.interface.js";

/**
 * Approved WhatsApp templates. The key is the `template` name from notification.templates.ts,
 * `sid` is the Twilio Content SID (from .env), and `variables` is the order of {{1}}, {{2}}, …
 * in the approved body. Values come from `message.params` by name.
 */
const WHATSAPP_TEMPLATES: Record<string, { sid: () => string | undefined; variables: string[] }> = {
  booking_received: {
    sid: () => process.env.TWILIO_TPL_BOOKING_RECEIVED,
    variables: ["name", "kind", "topic", "tutorName", "time"],
  },
  pool_joined: {
    sid: () => process.env.TWILIO_TPL_POOL_JOINED,
    variables: ["name", "topic", "tutorName", "time", "poolCount", "price", "seatsLeft"],
  },
  pool_full: {
    sid: () => process.env.TWILIO_TPL_POOL_FULL,
    variables: ["name", "topic", "tutorName", "time", "poolCount", "price"],
  },
  booking_confirmed: {
    sid: () => process.env.TWILIO_TPL_BOOKING_CONFIRMED,
    variables: ["name", "kind", "topic", "tutorName", "time", "price"],
  },
};

/**
 * Sends messages on WhatsApp through Twilio.
 * Enabled with NOTIFICATION_CHANNEL=whatsapp (see common.container.ts).
 *
 * WhatsApp only accepts approved templates for messages we start, so every message must
 * have an entry in WHATSAPP_TEMPLATES. Messages without one fail (and are logged by deliverAll).
 */
@injectable()
export class WhatsAppNotificationService implements INotificationService {
  async send(message: NotificationMessage): Promise<void> {
    const template = WHATSAPP_TEMPLATES[message.template];
    const contentSid = template?.sid();
    if (!template || !contentSid) {
      throw new Error(
        `No approved WhatsApp template for "${message.template}" (check its TWILIO_TPL_* env var)`,
      );
    }

    const contentVariables: Record<string, string> = {};
    template.variables.forEach((key, i) => {
      // Empty values are rejected by WhatsApp (e.g. chapter classes have no time yet)
      contentVariables[String(i + 1)] = message.params[key] || "To be confirmed";
    });

    await twilioClient.messages.create({
      from: process.env.TWILIO_WHATSAPP_NUMBER!, // whatsapp:+918289884788
      to: `whatsapp:${message.to.phoneNumber}`,
      contentSid,
      contentVariables: JSON.stringify(contentVariables),
    });
  }
}
