import type { LeadType, PreferredDays, PreferredTime } from "../types/lead.types";

export const LEAD_TYPE_LABELS: Record<LeadType, string> = {
  demo: "Demo class",
  request: "Tutor request",
  inquiry: "Inquiry",
};

export const PREFERRED_DAYS_LABELS: Record<PreferredDays, string> = {
  weekdays: "Weekdays",
  weekend: "Weekend",
};

export const PREFERRED_TIME_LABELS: Record<PreferredTime, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
};
