import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { updateMyFacultyProfile, type MyFacultyProfile } from "../../../api/faculty.api";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import type { ImagePayload } from "../../../shared/types/faculty.types";
import { timeStringToISOSlot } from "../../faculty-form/utils/schedule.utils";
import { draftOf, type ProfileDraft } from "../utils/profile.data";

export type ProfileDetails = {
  qualifications: string[];
  description: string;
  demoClass: string;
  /** only a newly uploaded photo */
  image?: ImagePayload;
};

/** Saves one change to the tutor's profile. Everything not changed is sent as it is now. */
export const useSaveProfile = (profile: MyFacultyProfile) => {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);

  const save = async (change: { draft?: ProfileDraft; details?: ProfileDetails }) => {
    const draft = change.draft ?? draftOf(profile);
    const details = change.details ?? {
      qualifications: profile.qualifications,
      description: profile.description,
      demoClass: profile.demoClass,
    };
    try {
      setSaving(true);
      const message = await updateMyFacultyProfile({
        ...details,
        subjects: draft.subjects,
        subjectSlots: draft.subjects.map(({ variantId }) => ({
          variantId,
          times: draft.slots
            .filter((s) => s.variantId === variantId)
            .map((s) => ({ day: s.day, ...timeStringToISOSlot(s.time) })),
        })),
      });
      toast.success(message);
      // the next change starts from what the server has now
      await queryClient.invalidateQueries({ queryKey: ["my-faculty-profile"] });
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    } finally {
      setSaving(false);
    }
  };

  return { save, saving };
};
