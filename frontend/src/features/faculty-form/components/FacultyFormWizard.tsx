import { useEffect, useRef } from "react";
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
}: {
  form: FacultyForm;
  /** the parent is saving (disables the footer) */
  saving: boolean;
  /** label of the final button, e.g. "Create faculty" or "Send application" */
  submitLabel: string;
  onCancel: () => void;
  onSubmit: () => void;
}) {
  const isLoading = saving || form.uploading || form.chapterWorking;

  /* each step starts at the top of the body */
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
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
          {form.step < form.lastStep ? (
            <AdminButton onClick={form.goNext} disabled={isLoading}>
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
