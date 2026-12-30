import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { updateMyFacultyProfile } from "../../../api/faculty.api";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import type { ImagePayload } from "../../../shared/types/faculty.types";
import { timeStringToISOSlot } from "../../faculty-form/utils/schedule.utils";
import type { ProfileDraft } from "../utils/profile.data";

export type ProfileDetails = {
  qualifications: string[];
  description: string;
  demoClass: string;
  /** only a newly uploaded photo */
  image?: ImagePayload;
};

/** Saves one part of the tutor's profile. The other part is not sent, so it cannot change or block the save. */
export const useSaveProfile = () => {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);

  const save = async ({ draft, details }: { draft: ProfileDraft; details?: never } | { details: ProfileDetails; draft?: never }) => {
    try {
      setSaving(true);
      const message = await updateMyFacultyProfile({
        ...details,
        ...(draft && {
          subjects: draft.subjects,
          subjectSlots: draft.subjects.map(({ variantId }) => ({
            variantId,
            times: draft.slots
              .filter((s) => s.variantId === variantId)
              .map((s) => ({ day: s.day, ...timeStringToISOSlot(s.time) })),
          })),
        }),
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
