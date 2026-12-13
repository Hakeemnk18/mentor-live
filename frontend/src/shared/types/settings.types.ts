/** Business details shown on the public site (Admin → Settings). */
export type BusinessInfo = {
  businessName: string;
  /** As shown on the site, e.g. "+91 88480 11309" */
  phone: string;
  /** Country code + number, digits only, e.g. "918848011309" */
  whatsappNumber: string;
  email: string;
  address: string | null;
};

export type BusinessInfoPayload = Omit<BusinessInfo, "address"> & { address: string };
