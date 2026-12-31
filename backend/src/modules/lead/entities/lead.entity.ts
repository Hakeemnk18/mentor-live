export const LEAD_TYPES = ["inquiry", "request", "demo"] as const;
export type LeadType = (typeof LEAD_TYPES)[number];
export type LeadStatus = "new" | "contacted" | "resolved";

/** When the student would like the demo class. Our team fixes the exact time with them. */
export const PREFERRED_DAYS = ["weekdays", "weekend"] as const;
export type PreferredDays = (typeof PREFERRED_DAYS)[number];
export const PREFERRED_TIMES = ["morning", "afternoon", "evening"] as const;
export type PreferredTime = (typeof PREFERRED_TIMES)[number];

export interface LeadProps {
  id: string | null;
  name: string;
  phone: string;
  email?: string | null;
  message?: string | null;
  purpose: string;
  type: LeadType;
  status?: LeadStatus;
  classId?: string | null;
  syllabusId?: string | null;
  className?: string | null;
  syllabusName?: string | null;
  /* demo class requests only */
  subjectName?: string | null;
  preferredDays?: PreferredDays | null;
  preferredTime?: PreferredTime | null;
  /** set when the demo was asked for from one tutor's profile */
  facultyId?: string | null;
  facultyName?: string | null;
}

export class Lead {
  public readonly id: string | null;
  public readonly name: string;
  public readonly phone: string;
  public readonly email: string | null;
  public readonly message: string | null;
  public readonly purpose: string;
  public readonly type: LeadType;
  public readonly status: LeadStatus;
  public readonly classId: string | null;
  public readonly syllabusId: string | null;
  public readonly className: string | null;
  public readonly syllabusName: string | null;
  public readonly subjectName: string | null;
  public readonly preferredDays: PreferredDays | null;
  public readonly preferredTime: PreferredTime | null;
  public readonly facultyId: string | null;
  public readonly facultyName: string | null;

  constructor(props: LeadProps) {
    this.id = props.id;
    this.name = props.name;
    this.phone = props.phone;
    this.email = props.email ?? null;
    this.message = props.message ?? null;
    this.purpose = props.purpose;
    this.type = props.type;
    this.status = props.status ?? "new";
    this.classId = props.classId ?? null;
    this.syllabusId = props.syllabusId ?? null;
    this.className = props.className ?? null;
    this.syllabusName = props.syllabusName ?? null;
    this.subjectName = props.subjectName ?? null;
    this.preferredDays = props.preferredDays ?? null;
    this.preferredTime = props.preferredTime ?? null;
    this.facultyId = props.facultyId ?? null;
    this.facultyName = props.facultyName ?? null;
  }

  updateStatus(status: LeadStatus): Lead {
    return new Lead({ ...this, status });
  }
}
