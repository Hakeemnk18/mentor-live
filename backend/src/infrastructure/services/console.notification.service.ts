import { injectable } from "tsyringe";
import type {
  INotificationService,
  NotificationMessage,
} from "../../core/ports/notification.service.interface.js";

/** Prints messages to the server log instead of sending them (used until WhatsApp is set up). */
@injectable()
export class ConsoleNotificationService implements INotificationService {
  async send(message: NotificationMessage): Promise<void> {
    console.log(
      `[Notification] ${message.template} → ${message.to.name} (${message.to.phoneNumber})\n${message.text}\n`,
    );
  }
}
