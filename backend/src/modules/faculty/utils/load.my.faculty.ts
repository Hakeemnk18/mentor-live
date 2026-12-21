import { CustomError } from "../../../core/errors/custom.error.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import type { IUserRepository } from "../../user/repositories/user.repository.interface.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import type { Faculty } from "../entities/faculty.entity.js";

/**
 * The faculty profile of the logged-in tutor. Refuses when there is none, or when the
 * profile is blocked or not approved (checked on every request, not only at login).
 */
export const loadMyFaculty = async (
  users: IUserRepository,
  faculties: IFacultyRepository,
  userId: string,
): Promise<Faculty> => {
  const user = await users.findById(userId);
  if (!user || user.role !== "faculty" || !user.facultyId) {
    throw new CustomError(ResponseMessages.FACULTY_NOT_FOUND, HttpStatusCode.NOT_FOUND);
  }
  const faculty = await faculties.findById(user.facultyId);
  if (!faculty) {
    throw new CustomError(ResponseMessages.FACULTY_NOT_FOUND, HttpStatusCode.NOT_FOUND);
  }
  if (!faculty.isPublic()) {
    throw new CustomError(ResponseMessages.ACCESS_DENIED, HttpStatusCode.FORBIDDEN);
  }
  return faculty;
};
