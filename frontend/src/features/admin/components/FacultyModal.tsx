import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import type { FacultyModalData } from "../../../shared/types/faculty.types";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import { saveAdminFacultyDraft, submitAdminFacultyDraft, type FacultyDraftLoad } from "../../../api/faculty.api";
import { useFacultyForm } from "../../faculty-form/hooks/useFacultyForm";
import FacultyFormWizard from "../../faculty-form/components/FacultyFormWizard";
import FacultyFormFrame from "../../faculty-form/components/FacultyFormFrame";
import { ADMIN_FORM_OPTIONS } from "../../faculty-form/constants";
import type { FacultySubmitPayload } from "../../faculty-form/types";

export type { FacultySubmitPayload } from "../../faculty-form/types";
// eslint-disable-next-line react-refresh/only-export-components
export { timeStringToISOSlot } from "../../faculty-form/utils/schedule.utils";

type Props = {
  open: boolean;
  mode: "create" | "edit";
  initialData?: FacultyModalData;
  /** Needed in edit mode so slot add/remove can call the API directly */
  facultyId?: string;
  syllabuses: { _id: string; name: string }[];
  classes: { _id: string; name: string }[];
  saving: boolean;
  onClose: () => void;
  /** Edit only: saves the changes to the faculty */
  onSubmit?: (payload: FacultySubmitPayload) => Promise<void>;
  /** Create only: a saved draft to continue (from the requests tab) */
  draft?: FacultyDraftLoad | null;
  /** Create only: called after the faculty is created, so the parent can refresh its list */
  onCreated?: () => void;
};

/**
 * Admin add / edit faculty. A frame around the shared faculty form (see features/faculty-form).
 * Create: Save draft keeps the work; Submit creates the faculty as approved (optionally with a login).
 */
export default function FacultyModal({
  open,
  mode,
  initialData,
  facultyId,
  syllabuses,
  classes,
  saving,
  onClose,
  onSubmit,
  draft,
  onCreated,
}: Props) {
  const createMode = mode === "create";

  /** The draft this creation is saved under (set on the first save). */
  const [draftId, setDraftId] = useState<string | null>(null);
  const [createLogin, setCreateLogin] = useState(false);
  const [createBusy, setCreateBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setDraftId(draft?.id ?? null);
      setCreateLogin(false);
    }
  }, [open, draft]);

  const form = useFacultyForm({
    open,
    mode,
    initialData,
    facultyId,
    syllabuses,
    classes,
    options: ADMIN_FORM_OPTIONS,
    draft: createMode ? draft ?? null : null,
  });

  if (!open) return null;

  const busy = saving || createBusy;
  const isLoading = busy || form.uploading || form.chapterWorking;

  /** Save draft: keeps the form as it is now. No full check. */
  const saveDraft = async (step: number = form.step): Promise<boolean> => {
    try {
      const data = await form.buildDraftData();
      const saved = await saveAdminFacultyDraft({
        id: draftId ?? undefined,
        contactEmail: form.contactEmail.trim().toLowerCase() || undefined,
        contactPhone: form.contactPhone || undefined,
        step,
        data,
      });
      setDraftId(saved.id);
      toast.success("Draft saved");
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    }
  };

  /** Create: full check, then save the complete form and submit the draft (approved). */
  const submitCreate = async () => {
    const payload = await form.buildPayload();
    if (!payload) return;
    try {
      setCreateBusy(true);
      const draftBody = await form.buildDraftData();
      const saved = await saveAdminFacultyDraft({
        id: draftId ?? undefined,
        contactEmail: payload.contactEmail,
        contactPhone: payload.contactPhone,
        step: form.lastStep,
        data: { ...draftBody, subjectSlots: payload.subjectSlots },
      });
      setDraftId(saved.id);

      const result = await submitAdminFacultyDraft(saved.id, createLogin);
      if (result.setPasswordUrl) {
        await navigator.clipboard?.writeText(result.setPasswordUrl).catch(() => undefined);
        toast.success("Faculty created. Set-password link copied.");
      } else {
        toast.success("Faculty created");
      }
      onCreated?.();
    } catch (err) {
      handleApiError(err);
    } finally {
      setCreateBusy(false);
    }
  };

  /** Edit: full check, then the parent saves the changes. */
  const submitEdit = async () => {
    const payload = await form.buildPayload();
    if (!payload) return;
    try {
      await onSubmit?.(payload);
    } catch {
      // the page shows the error
    }
  };

  return (
    <FacultyFormFrame title={createMode ? "Add a new faculty" : "Edit faculty"} busy={isLoading} onClose={onClose}>
        {/* Create: on the summary step, the admin can also create the tutor login */}
        {createMode && form.stepKey === "summary" && (
          <label className="flex items-start gap-2 px-4 sm:px-6 pt-3 text-sm text-[#2A1650] cursor-pointer">
            <input
              type="checkbox"
              checked={createLogin}
              onChange={(e) => setCreateLogin(e.target.checked)}
              className="mt-1"
            />
            <span>Create the tutor login and copy a set-password link (uses the email above)</span>
          </label>
        )}

        <FacultyFormWizard
          form={form}
          saving={busy}
          submitLabel={createMode ? "Create faculty" : "Save changes"}
          onCancel={onClose}
          onSubmit={createMode ? submitCreate : submitEdit}
          onSaveDraft={createMode ? saveDraft : undefined}
        />
    </FacultyFormFrame>
  );
}
