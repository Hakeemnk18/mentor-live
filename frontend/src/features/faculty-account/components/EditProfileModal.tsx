import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { getClassesList } from "../../../api/class.api";
import { getSyllabusList } from "../../../api/syllabus.api";
import { updateMyFacultyProfile, type MyFacultyProfile } from "../../../api/faculty.api";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import FacultyFormFrame from "../../faculty-form/components/FacultyFormFrame";
import FacultyFormWizard from "../../faculty-form/components/FacultyFormWizard";
import { TUTOR_FORM_OPTIONS } from "../../faculty-form/constants";
import { useFacultyForm } from "../../faculty-form/hooks/useFacultyForm";
import { toFormData } from "../utils/profile.data";

/** The tutor's edit form: the same step-by-step form used to create a faculty. */
export default function EditProfileModal({ profile, onClose }: { profile: MyFacultyProfile; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  // taken once when the modal opens: a background refetch must not reset what is being typed
  const [initialData] = useState(() => toFormData(profile));

  const syllabusQuery = useQuery({ queryKey: ["tutor-edit", "syllabus-list"], queryFn: getSyllabusList });
  const classQuery = useQuery({ queryKey: ["tutor-edit", "class-list"], queryFn: getClassesList });

  const form = useFacultyForm({
    open: true,
    mode: "edit",
    initialData,
    syllabuses: syllabusQuery.data ?? [],
    classes: classQuery.data ?? [],
    options: TUTOR_FORM_OPTIONS,
  });

  const submit = async () => {
    const payload = await form.buildPayload();
    if (!payload) return;
    try {
      setSaving(true);
      const message = await updateMyFacultyProfile({
        qualifications: payload.qualifications,
        description: payload.description,
        demoClass: payload.demoClass,
        // only a newly uploaded photo is sent
        image: payload.image?.url === profile.image?.url ? undefined : payload.image,
        subjects: payload.subjects,
        subjectSlots: payload.subjectSlots ?? [],
      });
      toast.success(message);
      await queryClient.invalidateQueries({ queryKey: ["my-faculty-profile"] });
      onClose();
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <FacultyFormFrame title="Edit your profile" busy={saving || form.uploading} onClose={onClose}>
      {syllabusQuery.isLoading || classQuery.isLoading ? (
        <p className="px-6 py-10 text-center text-sm text-gray-400">Loading…</p>
      ) : (
        <FacultyFormWizard form={form} saving={saving} submitLabel="Save changes" onCancel={onClose} onSubmit={submit} />
      )}
    </FacultyFormFrame>
  );
}
