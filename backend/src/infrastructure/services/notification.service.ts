import { injectable } from "tsyringe";
import { twilioClient } from "../../config/twilio.js";
import type {
  INotificationService,
  NotificationMessage,
} from "../../core/ports/notification.service.interface.js";

/**
 * Sends messages on WhatsApp through Twilio.
 * Enabled with NOTIFICATION_CHANNEL=whatsapp (see common.container.ts).
 *
 * TODO (WhatsApp go-live): messages we start must use approved templates. Map
 * `message.template` to the approved template (contentSid) and pass `message.params`
 * as contentVariables instead of the free-text body below.
 */
@injectable()
export class WhatsAppNotificationService implements INotificationService {
  async send(message: NotificationMessage): Promise<void> {
    await twilioClient.messages.create({
      from: process.env.TWILIO_WHATSAPP_NUMBER!, // whatsapp:+14155238886
      to: `whatsapp:${message.to.phoneNumber}`,
      body: message.text,
    });
  }
}
