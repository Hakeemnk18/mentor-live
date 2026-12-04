/** Days of the week a class slot can be on, in display order (Monday first). */
export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

export type Weekday = (typeof WEEKDAYS)[number];

/** Short labels for messages and exports ("Fri"). */
export const WEEKDAY_LABEL: Record<Weekday, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

/** 0 for Monday … 6 for Sunday, for sorting slots by day then time. */
export const dayOrder = (day: Weekday | string | undefined | null): number => {
  const i = WEEKDAYS.indexOf(day as Weekday);
  return i === -1 ? WEEKDAYS.length : i;
};
