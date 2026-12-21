export interface IReviewFacultyRequestUseCase {
  approve(facultyId: string, reviewerId: string): Promise<void>;
  reject(facultyId: string, reviewerId: string, reason: string): Promise<void>;
}
