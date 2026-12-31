import { useLayoutEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { AdminButton } from "../../admin/components/ui";
import type { FacultyForm } from "../hooks/useFacultyForm";
import { STEP_META } from "../constants";
import { WizardStepper } from "./WizardStepper";
import ProfileStep from "./ProfileStep";
import PhotoStep from "./PhotoStep";
import SubjectsStep from "./SubjectsStep";
import TimesStep from "./TimesStep";
import ChaptersStep from "./ChaptersStep";
import ContactStep from "./ContactStep";
import SummaryStep from "./SummaryStep";

/**
 * The whole step-by-step faculty form: stepper, the current step, and Back / Next / Save footer.
 * Used by the admin modal and the public sign-up page. The parent supplies the frame (modal or page)
 * and what happens on submit.
 */
export default function FacultyFormWizard({
  form,
  saving,
  submitLabel,
  onCancel,
  onSubmit,
  onSaveDraft,
}: {
  form: FacultyForm;
  /** the parent is saving (disables the footer) */
  saving: boolean;
  /** label of the final button, e.g. "Create faculty" or "Send application" */
  submitLabel: string;
  onCancel: () => void;
  onSubmit: () => void;
  /** Create only: saves the form as a draft at the given step. Returns true when it was saved. */
  onSaveDraft?: (step: number) => Promise<boolean>;
}) {
  const [draftBusy, setDraftBusy] = useState(false);
  const isLoading = saving || form.uploading || form.chapterWorking || draftBusy;

  /* Save draft: small checks, then save. Stays on the step. */
  const saveDraft = async () => {
    if (!onSaveDraft) return;
    const problem = form.draftCheck();
    if (problem) {
      toast.error(problem);
      return;
    }
    setDraftBusy(true);
    try {
      await onSaveDraft(form.step);
    } finally {
      setDraftBusy(false);
    }
  };

  /* Next: validate this step, save in the background, and move on only if the save worked. */
  const nextStep = async () => {
    if (!onSaveDraft) {
      form.goNext();
      return;
    }
    if (!form.validateStep()) return;
    const problem = form.draftCheck();
    if (problem) {
      toast.error(problem);
      return;
    }
    setDraftBusy(true);
    try {
      const next = Math.min(form.step + 1, form.lastStep);
      // the draft is stored at the step the tutor moves to, so a resume opens there
      const saved = await onSaveDraft(next);
      if (saved) form.goToStep(next);
    } finally {
      setDraftBusy(false);
    }
  };

  /* Public: a draft can only be saved once the phone is verified */
  const draftLocked = form.options.verifyPhone && !form.phoneVerified;

  /* each step starts at the top of the body */
  const bodyRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [form.step]);

  return (
    <>
      <WizardStepper
        steps={form.flow.map((k) => STEP_META[k])}
        step={form.step}
        onGo={form.goToStepChecked}
      />

      <div ref={bodyRef} className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-6">
        <StepBody form={form} />
      </div>

      <div className="border-t border-[#EFE9FA] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 bg-white rounded-b-2xl">
        <AdminButton
          variant="outline"
          onClick={form.step === 0 ? onCancel : form.goBack}
          disabled={isLoading}
        >
          {form.step === 0 ? "Cancel" : "Back"}
        </AdminButton>

        <div className="flex items-center gap-2">
          {/* Edit: save from any step (full validation; jumps to the step with an error) */}
          {form.mode === "edit" && form.step < form.lastStep && (
            <AdminButton variant="soft" onClick={onSubmit} loading={isLoading}>
              {form.uploading ? "Uploading…" : saving ? "Saving…" : "Save changes"}
            </AdminButton>
          )}
          {/* Create: save as a draft from the Profile step on (no full check; stays on this step).
              The contact step has no button: the draft is stored as soon as the number is verified. */}
          {form.mode === "create" && onSaveDraft && form.stepKey !== "contact" && form.step < form.lastStep && (
            <AdminButton
              variant="soft"
              onClick={saveDraft}
              disabled={isLoading || draftLocked}
              title={draftLocked ? "Verify your mobile number first" : undefined}
            >
              {draftBusy ? "Saving…" : "Save draft"}
            </AdminButton>
          )}
          {form.step < form.lastStep ? (
            <AdminButton onClick={nextStep} disabled={isLoading || draftLocked}>
              {form.stepKey === "chapters" && form.chapterSlots.length === 0 ? "Skip" : "Next"}
            </AdminButton>
          ) : (
            <AdminButton onClick={onSubmit} loading={isLoading}>
              {form.uploading ? "Uploading…" : saving ? "Saving…" : submitLabel}
            </AdminButton>
          )}
        </div>
      </div>
    </>
  );
}

/** Renders only the current step */
function StepBody({ form }: { form: FacultyForm }) {
  switch (form.stepKey) {
    case "profile":
      return <ProfileStep form={form} />;
    case "photo":
      return <PhotoStep form={form} />;
    case "subjects":
      return <SubjectsStep form={form} />;
    case "times":
      return <TimesStep form={form} />;
    case "chapters":
      return <ChaptersStep form={form} />;
    case "contact":
      return <ContactStep form={form} />;
    case "summary":
      return <SummaryStep form={form} />;
  }
}
