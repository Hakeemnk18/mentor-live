import type { LeadStatus, LeadType, PreferredDays, PreferredTime } from "../entities/lead.entity.js";

export interface LeadListItem {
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
  subjectName: string | null;
  preferredDays: PreferredDays | null;
  preferredTime: PreferredTime | null;
  facultyId: string | null;
  facultyName: string | null;
  createdAt: Date;
}
