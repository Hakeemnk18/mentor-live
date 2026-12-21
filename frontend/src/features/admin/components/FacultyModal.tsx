import type { FacultyModalData } from "../../../shared/types/faculty.types";
import { useFacultyForm } from "../../faculty-form/hooks/useFacultyForm";
import FacultyFormWizard from "../../faculty-form/components/FacultyFormWizard";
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
  onSubmit: (payload: FacultySubmitPayload) => Promise<void>;
};

/**
 * Admin add / edit faculty. A frame around the shared faculty form (see features/faculty-form).
 * Admin sees every section: demo class, home-page switch, chapter classes.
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
}: Props) {
  const form = useFacultyForm({
    open,
    mode,
    initialData,
    facultyId,
    syllabuses,
    classes,
    options: ADMIN_FORM_OPTIONS,
  });

  if (!open) return null;

  const isLoading = saving || form.uploading || form.chapterWorking;

  const handleSubmit = async () => {
    const payload = await form.buildPayload();
    if (!payload) return;
    try {
      await onSubmit(payload);
    } catch {
      // the page shows the error
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={!isLoading ? onClose : undefined} />

      <div className="relative w-full max-w-2xl mx-3 sm:mx-4 bg-white rounded-2xl shadow-xl flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#EFE9FA] px-4 sm:px-6 py-4">
          <h2 className="text-base font-semibold text-[#2A1650]">
            {mode === "create" ? "Add a new faculty" : "Edit faculty"}
          </h2>
          <button
            type="button"
            onClick={!isLoading ? onClose : undefined}
            aria-label="Close"
            className="w-9 h-9 -mr-2 rounded-full flex items-center justify-center text-gray-400 hover:text-[#6D35D9] hover:bg-[#F4F1FA] cursor-pointer"
          >
            <svg className="w-5 h-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>

        <FacultyFormWizard
          form={form}
          saving={saving}
          submitLabel={mode === "create" ? "Create faculty" : "Save changes"}
          onCancel={onClose}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  );
}
