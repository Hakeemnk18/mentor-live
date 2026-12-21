export interface FeeChangeLine {
  variantId: string;
  subjectName: string;
  className: string;
  syllabusName: string;
  oldPrice: number;
  newPrice: number;
}

export interface FeeChangeRequestView {
  facultyId: string;
  name: string;
  submittedAt: string;
  lines: FeeChangeLine[];
}

export interface IListFeeChangesUseCase {
  execute(): Promise<FeeChangeRequestView[]>;
}

export interface IReviewFeeChangeUseCase {
  approve(facultyId: string): Promise<void>;
  reject(facultyId: string, reason: string): Promise<void>;
}
