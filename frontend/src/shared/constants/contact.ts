import type { BusinessInfo } from "../types/settings.types";

/**
 * Fallback business details, used until the saved ones load (or if loading fails).
 * The real values are edited in Admin → Settings; see useBusinessInfo.
 */
export const DEFAULT_BUSINESS_INFO: BusinessInfo = {
  businessName: "Mentor Live",
  phone: "+91 88480 11309",
  whatsappNumber: "918848011309",
  email: "info@mentorlive.com",
  address: null,
};

/** Social profiles. Leave url as null until the profile exists — it shows as "Coming soon". */
export type SocialNetwork = "instagram" | "youtube" | "facebook" | "x";
export const SOCIAL_LINKS: { network: SocialNetwork; name: string; handle: string; url: string | null }[] = [
  { network: "instagram", name: "Instagram", handle: "@mentorlive.in", url: "https://www.instagram.com/mentorlive.in/" },
  { network: "youtube", name: "YouTube", handle: "Mentorlive", url: null },
  { network: "facebook", name: "Facebook", handle: "Mentorlive", url: null },
  { network: "x", name: "X", handle: "@mentorlive", url: null },
];
