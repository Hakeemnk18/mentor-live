import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";

/** What the student types on the demo form */
export type DemoDetails = {
  name: string;
  country: CountryCode;
  phone: string;
};

/** One message per field of the demo form */
export type DemoErrors = Partial<Record<"name" | "phone" | "classId" | "syllabusId", string>>;

export const EMPTY_DEMO_DETAILS: DemoDetails = { name: "", country: "IN", phone: "" };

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
