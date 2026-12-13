export interface BusinessInfoProps {
  businessName: string;
  /** Shown on the site, e.g. "+91 88480 11309" */
  phone: string;
  /** Country code + number, digits only, e.g. "918848011309" */
  whatsappNumber: string;
  email: string;
  address?: string | null;
}

/** The business details shown on the public site (footer, contact buttons, legal pages). */
export class BusinessInfo {
  public readonly businessName: string;
  public readonly phone: string;
  public readonly whatsappNumber: string;
  public readonly email: string;
  public readonly address: string | null;

  constructor(props: BusinessInfoProps) {
    this.businessName = props.businessName;
    this.phone = props.phone;
    this.whatsappNumber = props.whatsappNumber;
    this.email = props.email;
    this.address = props.address?.trim() ? props.address.trim() : null;
  }
}
