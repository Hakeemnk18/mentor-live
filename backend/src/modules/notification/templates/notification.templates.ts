/**
 * Message templates. Each one returns the template key, its values (for WhatsApp approved
 * templates later) and the full text. Change wording here only.
 */

type Rendered = { template: string; params: Record<string, string>; text: string };

import { WEEKDAY_LABEL } from "../../../core/shared/type/weekday.type.js";
import type { SlotTime } from "../type/notification.type.js";

type ClassParams = {
  name: string;
  tutorName: string;
  topic: string;
  /** class slot(s): day + time; empty when not fixed yet */
  times: SlotTime[];
};

export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

/** "Fri 4:30 PM" — slot times are stored as a clock time in UTC (same as the website shows). */
const formatTimes = (times: SlotTime[]) =>
  times
    .map(
      (t) =>
        `${WEEKDAY_LABEL[t.day] ?? ""} ${t.time.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" })}`.trim(),
    )
    .join(", ");

/** "Mathematics · Class 10 · CBSE with Anjali Menon (Fri 4:30 PM)" */
const classLine = (p: ClassParams) => {
  const when = p.times.length ? ` (${formatTimes(p.times)})` : "";
  return `${p.topic} with ${p.tutorName}${when}`;
};

const baseParams = (p: ClassParams) => ({
  name: firstName(p.name),
  topic: p.topic,
  tutorName: p.tutorName,
  time: formatTimes(p.times),
});

/** Booking request received (status "interested", not confirmed yet). */
export function bookingReceived(p: ClassParams & { isPool: boolean }): Rendered {
  const kind = p.isPool ? "pool class" : "one-on-one class";
  return {
    template: "booking_received",
    params: { ...baseParams(p), kind },
    text:
      `Hi ${firstName(p.name)}! 👋 We got your booking request for a ${kind}: ${classLine(p)}.\n` +
      `Our team will contact you soon to confirm it.`,
  };
}

/** A new student joined the pool, so the fee per student dropped. */
export function poolJoined(
  p: ClassParams & { poolCount: number; poolLimit: number; price: number; previousPrice: number },
): Rendered {
  const seatsLeft = Math.max(p.poolLimit - p.poolCount, 0);
  return {
    template: "pool_joined",
    params: {
      ...baseParams(p),
      poolCount: String(p.poolCount),
      price: inr(p.price),
      previousPrice: inr(p.previousPrice),
      seatsLeft: String(seatsLeft),
    },
    text:
      `Hi ${firstName(p.name)}! 🙌 A new student just joined your pool class: ${classLine(p)}.\n` +
      `Now ${p.poolCount} students, your fee dropped from ${inr(p.previousPrice)} to ${inr(p.price)} each.\n` +
      `${seatsLeft} seat${seatsLeft === 1 ? "" : "s"} left. Invite a friend to lower it even more!`,
  };
}

/** The last seat was taken: the fee is final. */
export function poolFull(p: ClassParams & { poolCount: number; price: number }): Rendered {
  return {
    template: "pool_full",
    params: { ...baseParams(p), poolCount: String(p.poolCount), price: inr(p.price) },
    text:
      `Hi ${firstName(p.name)}! 🎉 Your pool class is full: ${classLine(p)}.\n` +
      `${p.poolCount} students, final fee ${inr(p.price)} each.\n` +
      `Our team will contact you soon to confirm the class.`,
  };
}

/** The admin confirmed the booking. */
export function bookingConfirmed(p: ClassParams & { isPool: boolean; groupSize: number; price: number }): Rendered {
  const group = p.isPool ? `pool class (${p.groupSize} students)` : "one-on-one class";
  return {
    template: "booking_confirmed",
    params: { ...baseParams(p), kind: group, price: inr(p.price) },
    text:
      `Hi ${firstName(p.name)}! ✅ Your ${group} is confirmed: ${classLine(p)}.\n` +
      `Your fee: ${inr(p.price)}. See you in class!`,
  };
}

/** Fee per student in a group of `count` (same rounding as the fee tiers on the tutor page). */
export const perStudent = (price: number, count: number) => Math.round(price / Math.max(count, 1));
