export interface ISetFacultyPasswordUseCase {
  execute(token: string, password: string): Promise<void>;
  isLinkValid(token: string): Promise<boolean>;
}
