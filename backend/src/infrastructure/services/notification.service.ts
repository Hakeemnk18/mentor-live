import { injectable } from "tsyringe";
import { twilioClient } from "../../config/twilio.js";
import { INotificationService, type PoolUpdate } from "../../core/ports/notification.service.interface.js";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Slot times are stored as a clock time in UTC (same as the website shows). */
const formatTime = (d: Date) =>
  d.toLocaleString("en-IN", { weekday: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" });

/** The message text for a pool update (kept here so the WhatsApp version uses the same words). */
export function poolUpdateText(u: PoolUpdate): string {
  const firstName = u.to.name.trim().split(/\s+/)[0] || "there";
  const when = u.time ? ` (${formatTime(u.time)})` : "";
  const what = `${u.topic} with ${u.tutorName}${when}`;

  if (u.kind === "full") {
    return (
      `Hi ${firstName}! 🎉 Your pool class is full: ${what}.\n` +
      `${u.poolCount} students, final fee ${inr(u.pricePerStudent)} each.\n` +
      `Our team will contact you soon to confirm the class.`
    );
  }

  const seatsLeft = Math.max(u.poolLimit - u.poolCount, 0);
  return (
    `Hi ${firstName}! 🙌 A new student just joined your pool class: ${what}.\n` +
    `Now ${u.poolCount} students, your fee dropped from ${inr(u.previousPricePerStudent)} to ${inr(u.pricePerStudent)} each.\n` +
    `${seatsLeft} seat${seatsLeft === 1 ? "" : "s"} left. Invite a friend to lower it even more!`
  );
}

@injectable()
export class WhatsAppNotificationService
  implements INotificationService
{
  async sendBookingConfirmation(
    phoneNumber: string,
    bookingId: string
  ): Promise<void> {
    await twilioClient.messages.create({
      from: process.env.TWILIO_WHATSAPP_NUMBER!, // whatsapp:+14155238886
      to: `whatsapp:${phoneNumber}`,
      body: `✅ Booking confirmed.\nBooking ID: ${bookingId}`,
    });
  }

  /** For now only logged. TODO: send on WhatsApp (same text) once the WhatsApp integration is ready. */
  async sendPoolUpdate(update: PoolUpdate): Promise<void> {
    console.log(
      `[PoolUpdate] ${update.kind.toUpperCase()} → ${update.to.name} (${update.to.phoneNumber})\n${poolUpdateText(update)}\n`,
    );
  }
}
