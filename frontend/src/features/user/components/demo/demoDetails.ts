import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";
import type { PreferredDays, PreferredTime } from "../../../../shared/types/lead.types";

/** What the student types on the second step of the demo form */
export type DemoDetails = {
  name: string;
  country: CountryCode;
  phone: string;
  email: string;
  message: string;
  preferredDays: PreferredDays | "";
  preferredTime: PreferredTime | "";
};

export type DemoErrors = Partial<Record<keyof DemoDetails, string>>;

export const EMPTY_DEMO_DETAILS: DemoDetails = {
  name: "",
  country: "IN",
  phone: "",
  email: "",
  message: "",
  preferredDays: "",
  preferredTime: "",
};

/** International format (+919876543210), or "" when the number isn't valid for the country */
export const toInternationalPhone = ({ phone, country }: Pick<DemoDetails, "phone" | "country">) => {
  const parsed = parsePhoneNumberFromString(phone, country);
  return parsed?.isValid() ? parsed.number : "";
};

/** A pasted full number (+971…) switches the country by itself */
export const readPhone = (value: string): Partial<DemoDetails> => {
  const parsed = value.trim().startsWith("+") ? parsePhoneNumberFromString(value) : undefined;
  return parsed?.country ? { country: parsed.country, phone: parsed.nationalNumber } : { phone: value };
};

export const validateDemoDetails = (d: DemoDetails): DemoErrors => {
  const errors: DemoErrors = {};
  if (d.name.trim().length < 2) errors.name = "Enter your name";
  if (!toInternationalPhone(d)) errors.phone = "Enter a valid phone number for the selected country";
  if (d.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) errors.email = "Enter a valid email address";
  return errors;
};
