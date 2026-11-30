/**
 * One message to one person, already prepared by a notification use case.
 *
 * - `template` + `params`: the message as a template key and its values. WhatsApp only allows
 *   pre-approved templates for messages we start, so the WhatsApp channel maps the key to an
 *   approved template and fills it with these values.
 * - `text`: the same message as plain text (console, or channels that accept free text).
 */
export type NotificationMessage = {
  to: { name: string; phoneNumber: string };
  template: string;
  params: Record<string, string>;
  text: string;
};

/** A channel that delivers messages (console for now, WhatsApp later). */
export abstract class INotificationService {
  abstract send(message: NotificationMessage): Promise<void>;
}
