import { useQuery } from "@tanstack/react-query";
import { getProfileChanges } from "../../../api/faculty.api";

export const PROFILE_CHANGES_KEY = ["profile-changes"];

/** Tutor changes waiting for the admin. Shared by the menu badge, the faculty table and the review tab. */
export const useProfileChanges = (enabled = true) =>
  useQuery({ queryKey: PROFILE_CHANGES_KEY, queryFn: getProfileChanges, enabled });
