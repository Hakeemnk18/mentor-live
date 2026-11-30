import type {
  INotificationService,
  NotificationMessage,
} from "../../../core/ports/notification.service.interface.js";

/** Sends every message; one failure never stops the others. Failures are logged. */
export async function deliverAll(
  notifier: INotificationService,
  messages: NotificationMessage[],
): Promise<void> {
  const results = await Promise.allSettled(messages.map((m) => notifier.send(m)));
  results.forEach((r, i) => {
    if (r.status === "rejected") {
      console.error(`[Notification] Failed to send ${messages[i]!.template} to ${messages[i]!.to.phoneNumber}:`, r.reason);
    }
  });
}
