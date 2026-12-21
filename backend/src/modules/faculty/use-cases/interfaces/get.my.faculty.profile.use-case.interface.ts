export interface MySubjectView {
  variantId: string;
  subjectName: string;
  className: string;
  syllabusName: string;
  /** live fee */
  price: number;
}

export interface MyFacultyProfileView {
  id: string;
  name: string;
  status: string;
  rejectionReason: string | null;
  qualifications: string[];
  description: string;
  demoClass: string;
  image: { url: string; publicId: string } | null;
  subjects: MySubjectView[];
  /** fee changes waiting for admin: variantId → new fee */
  pendingFees: { variantId: string; price: number }[];
  pendingSince: string | null;
  feeChangeRejectionReason: string | null;
}

export interface IGetMyFacultyProfileUseCase {
  execute(userId: string): Promise<MyFacultyProfileView>;
}
