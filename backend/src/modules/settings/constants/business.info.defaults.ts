import type { BusinessInfoProps } from "../entities/business.info.entity.js";

/**
 * Used until an admin saves the settings for the first time,
 * so the live site keeps showing the same details as before.
 */
export const DEFAULT_BUSINESS_INFO: BusinessInfoProps = {
  businessName: "Mentor Live",
  phone: "+91 88480 11309",
  whatsappNumber: "918848011309",
  email: "info@mentorlive.com",
  address: null,
};
