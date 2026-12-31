export type LeadType = "inquiry" | "request" | "demo";
export type LeadStatus = "new" | "contacted" | "resolved";
export type PreferredDays = "weekdays" | "weekend";
export type PreferredTime = "morning" | "afternoon" | "evening";

/** Filled in on demo class requests only */
export interface DemoLeadFields {
  subjectName: string | null;
  preferredDays: PreferredDays | null;
  preferredTime: PreferredTime | null;
  /** set when the demo was asked for from one tutor's profile */
  facultyId: string | null;
  facultyName: string | null;
}

export interface Lead extends DemoLeadFields {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  message: string | null;
  purpose: string;
  type: LeadType;
  status: LeadStatus;
  classId: string | null;
  syllabusId: string | null;
  className: string | null;
  syllabusName: string | null;
  createdAt: string;
}

export interface CreateLeadPayload extends Partial<DemoLeadFields> {
  name: string;
  phone: string;
  email?: string | null;
  message?: string | null;
  purpose: string;
  type: LeadType;
  classId?: string | null;
  syllabusId?: string | null;
  className?: string | null;
  syllabusName?: string | null;
}

export interface GetLeadsParams {
  page?: number;
  limit?: number;
  search?: string;
  sort?: string;
  type?: LeadType | "";
  status?: LeadStatus | "";
}

export interface GetLeadsResponse {
  data: Lead[];
  total: number;
  totalPages: number;
  currentPage: number;
}
