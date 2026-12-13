import { useQuery } from "@tanstack/react-query";
import { getBusinessInfo } from "../../api/settings.api";
import { DEFAULT_BUSINESS_INFO } from "../constants/contact";
import type { BusinessInfo } from "../types/settings.types";

export const BUSINESS_INFO_QUERY_KEY = ["business-info"] as const;

/** Phone as a tel: link value, e.g. "+918848011309" */
export const phoneToTel = (phone: string) => phone.replace(/[^\d+]/g, "");

/** WhatsApp chat link for a number (digits only, with country code) */
export const whatsappLink = (number: string) =>
  `https://api.whatsapp.com/send?phone=${number.replace(/\D/g, "")}`;

/**
 * Business details for the public site (Admin → Settings).
 * Loaded once and shared by every component; shows the defaults until it loads,
 * so the page never shows empty contact details.
 */
export const useBusinessInfo = () => {
  const { data } = useQuery<BusinessInfo>({
    queryKey: BUSINESS_INFO_QUERY_KEY,
    queryFn: getBusinessInfo,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });

  const info = data ?? DEFAULT_BUSINESS_INFO;
  return {
    ...info,
    phoneTel: phoneToTel(info.phone),
    whatsappUrl: whatsappLink(info.whatsappNumber),
  };
};
