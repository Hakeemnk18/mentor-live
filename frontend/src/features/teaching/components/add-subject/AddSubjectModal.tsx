import { useLayoutEffect, useRef, useState } from "react";
import { AdminButton, AdminModal } from "../../../admin/components/ui";
import type { NewSubject, TeachingSubject } from "../../types";
import { NOT_ADDED } from "../../utils/week";
import { emptyPick, itemsOf, picksProblem, type Pick } from "../../utils/pick";
import { EMPTY_PLAN, groupByWeek, keepItems, openTimes, weekOf, type Plan } from "../../utils/plan";
import CheckStep from "./CheckStep";
import PickStep from "./PickStep";
import TimesStep from "./TimesStep";

const STEPS = ["Subjects and fees", "Class times", "Check everything"];

/** Add one or more subjects in three steps. Current subjects are never changed from here. */
export default function AddSubjectModal({
  subjects,
  checkNote,
  nextSteps,
  saveLabel,
  saving,
  onSave,
  onClose,
}: {
  /** what the tutor has now */
  subjects: TeachingSubject[];
  checkNote: string;
  /** shown on the last step when the subjects need approval */
  nextSteps?: string[];
  saveLabel: string;
  saving: boolean;
  onSave: (added: NewSubject[]) => void;
  onClose: () => void;
}) {
  const kept = subjects.filter((s) => s.status !== "removing");
  const sources = kept.filter((s) => openTimes(s).length > 0);

  const [step, setStep] = useState(0);
  const [picks, setPicks] = useState<Pick[]>(() => [emptyPick(1)]);
  const [plan, setPlan] = useState<Plan>(EMPTY_PLAN);
  const [activeId, setActiveId] = useState("");
  const [error, setError] = useState("");
  /** a time is typed on step 2 but not added */
  const [pending, setPending] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  const items = itemsOf(picks);

  // every step starts at its top, not where the last one was scrolled to
  useLayoutEffect(() => {
    top.current?.parentElement?.scrollTo({ top: 0 });
  }, [step]);

  const goTo = (next: number) => {
    setStep(next);
    setError("");
  };

  const next = () => {
    if (step === 0) {
      const problem = picksProblem(picks);
      return problem ? setError(problem) : goTo(1);
    }
    if (step === 1) {
      if (pending) return setError(NOT_ADDED);
      const missing = items.find((i) => weekOf(plan, i.id).length === 0);
      if (!missing) return goTo(2);
      setActiveId(missing.id);
      return setError(
        plan.same ? "Add a class time, then choose its days" : `${missing.label}: add class times`,
      );
    }
    onSave(items.map((i) => ({ variantId: i.id, price: Number(i.fee), times: weekOf(plan, i.id) })));
  };

  return (
    <AdminModal
      open
      size="lg"
      title="Add subjects"
      description={`Step ${step + 1} of 3 · ${STEPS[step]}`}
      closeOnBackdrop={false}
      closeOnEsc={false}
      onClose={() => !saving && onClose()}
      footer={
        <>
          {error && <p role="alert" className="m-0 mr-auto min-w-0 text-xs text-red-500">{error}</p>}
          <AdminButton variant="outline" onClick={step === 0 ? onClose : () => goTo(step - 1)} disabled={saving}>
            {step === 0 ? "Cancel" : "Back"}
          </AdminButton>
          <AdminButton onClick={next} loading={saving}>
            {step < 2 ? "Next" : saveLabel}
          </AdminButton>
        </>
      }
    >
      <div ref={top}>
        {step === 0 && (
          <PickStep
            picks={picks}
            taken={new Set(subjects.map((s) => s.id))}
            onChange={(value) => { setPicks(value); setPlan(keepItems(plan, itemsOf(value))); setError(""); }}
          />
        )}
        {step === 1 && (
          <TimesStep
            items={items}
            plan={plan}
            activeId={activeId}
            sources={sources}
            onActive={(id) => { setActiveId(id); setError(""); }}
            onChange={(value) => { setPlan(value); setError(""); }}
            onPending={setPending}
          />
        )}
        {step === 2 && (
          <CheckStep picks={picks} weeks={groupByWeek(plan, items)} note={checkNote} nextSteps={nextSteps} onEdit={goTo} />
        )}
      </div>
    </AdminModal>
  );
}
