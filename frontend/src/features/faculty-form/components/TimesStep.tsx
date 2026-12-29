import { useState } from "react";
import toast from "react-hot-toast";
import ConfirmModal from "../../admin/components/ConfirmModal";
import TimeInput from "../../../shared/components/TimeInput";
import { formatTimeAMPM } from "../../../shared/utils/time.utils";
import { WEEKDAYS, type Weekday } from "../../../shared/utils/day.utils";
import type { FacultyForm } from "../hooks/useFacultyForm";
import { ALL_SUBJECTS } from "../constants";
import { rowDays } from "../utils/schedule.utils";
import { FormSection } from "./FormParts";
import ScheduleGrid from "./ScheduleGrid";

const pill = "h-8 px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer";

const QUICK_FILLS: { label: string; days: Weekday[] }[] = [
  { label: "Every day", days: [...WEEKDAYS] },
  { label: "Mon – Fri", days: ["mon", "tue", "wed", "thu", "fri"] },
  { label: "Sat – Sun", days: ["sat", "sun"] },
];

/**
 * Step 4: class times. Part 1 adds times of day (one time, or a range). Part 2 ticks the days
 * for each time, either shared by every subject or one grid per subject.
 */
export default function TimesStep({ form }: { form: FacultyForm }) {
  const { timeRows, errors } = form;
  /** asking before one subject's times replace the different times of the others */
  const [askShared, setAskShared] = useState(false);
  // public sign-up and the tutor's own edit speak to the tutor, admin does not
  const isTutor = form.options.verifyPhone || !!form.options.editSchedule;

  // Subjects that get times in this step (see needsTimes in the form hook)
  const allVariants = form.subjectGroups
    .flatMap((g) => g.selectedVariants.map((v) => ({ variantId: v._id, label: form.variantLabel.get(v._id) ?? v.subjectName })))
    .filter((v) => form.needsTimes(v.variantId));

  const activeId = allVariants.some((v) => v.variantId === form.scheduleVariantId)
    ? form.scheduleVariantId
    : allVariants[0]?.variantId ?? "";
  const active = allVariants.find((v) => v.variantId === activeId);
  const others = allVariants.filter((v) => v.variantId !== activeId).map((v) => v.variantId);
  const variantIds = allVariants.map((v) => v.variantId);

  /* the grid being edited: the shared schedule, or the open subject's */
  const gridKey = form.sameSchedule ? ALL_SUBJECTS : activeId;
  const gridLabel = form.sameSchedule
    ? `all ${allVariants.length} subject${allVariants.length === 1 ? "" : "s"}`
    : active?.label ?? "";
  const gridSlots = timeRows.reduce((n, r) => n + rowDays(r, gridKey).length, 0);
  const totalSlots = variantIds.reduce((n, v) => n + form.slotCount(v), 0);

  return (
    <FormSection>
      <p className="text-sm font-medium text-gray-700">
        Class times<span className="text-[#FF6B5E] ml-0.5" aria-hidden>*</span>
      </p>
      {errors.slots && <p className="text-xs text-red-500 mb-2">{errors.slots}</p>}

      {form.options.editSchedule && (
        <p className="m-0 rounded-lg bg-[#F4F1FA] px-3 py-2 text-xs text-[#655B7E]">
          These are your open class times. Booked or blocked times are not listed here and stay as they are.
        </p>
      )}

      <div className="space-y-4">
        {/* ── 1. Times of day ── */}
        <div className="rounded-xl border border-[#E4DDF2] p-3 sm:p-4 space-y-3">
          <div>
            <p className="m-0 text-sm font-semibold text-[#2A1650]">
              {isTutor ? "1. When are you free to teach?" : "1. Times of day"}
            </p>
            <p className="m-0 mt-0.5 text-xs text-gray-500">
              Choose a start and end time. Each class is 1 hour, so 4 PM to 7 PM makes 3 classes (4, 5 and 6 PM).
            </p>
          </div>

          {/* a range: start and end on their own lines, inputs lined up in one column */}
          <div className="grid grid-cols-[3rem_1fr] items-center gap-x-2 gap-y-2">
            <span className="text-xs font-medium text-gray-600">Start</span>
            <TimeInput
              key={`from-${form.rangeKey}`}
              value={form.rangeFrom}
              onChange={(v) => { form.setRangeFrom(v); form.setSlotError(""); }}
            />
            <span className="text-xs font-medium text-gray-600">End</span>
            <TimeInput
              key={`to-${form.rangeKey}`}
              value={form.rangeTo}
              onChange={(v) => { form.setRangeTo(v); form.setSlotError(""); }}
            />
          </div>
          <button
            type="button"
            onClick={form.handleAddRange}
            disabled={!form.rangeFrom || !form.rangeTo}
            className="w-full sm:w-auto h-10 px-4 inline-flex items-center justify-center rounded-full text-sm font-semibold text-white bg-[#6D35D9] hover:bg-[#5B2BC0] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            + Add these class times
          </button>

          {/* or a single class */}
          <div className="border-t border-[#EFE9FA] pt-3 space-y-2">
            <p className="m-0 text-xs text-gray-500">Or add just one class by its start time</p>
            <div className="grid grid-cols-[3rem_1fr] items-center gap-x-2">
              <span className="text-xs font-medium text-gray-600">Start</span>
              <TimeInput
                key={form.newRowTimeKey}
                value={form.newRowTime}
                onChange={(v) => { form.setNewRowTime(v); form.setSlotError(""); }}
                hasError={!!form.slotError}
              />
            </div>
            <button
              type="button"
              onClick={form.handleAddTimeRow}
              disabled={!form.newRowTime}
              className="w-full sm:w-auto h-10 px-4 inline-flex items-center justify-center rounded-full text-sm font-semibold text-[#6D35D9] bg-[#F4F1FA] cursor-pointer hover:bg-[#EDE6FB] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              + Add one class
            </button>
          </div>

          {form.slotError && <p className="m-0 text-xs text-red-500">{form.slotError}</p>}
          {timeRows.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {timeRows.map((r) => (
                <span key={r.time} className="inline-flex items-center gap-1 pl-2.5 pr-1 h-7 rounded-full bg-[#F4F1FA] text-xs font-semibold text-[#2A1650]">
                  {formatTimeAMPM(r.time)}
                  <button
                    type="button"
                    onClick={() => form.handleRemoveTimeRow(r.time)}
                    className="w-5 h-5 rounded-full text-gray-400 hover:text-red-500 hover:bg-white leading-none"
                    aria-label={`Remove ${formatTimeAMPM(r.time)}`}
                    title="Remove this time"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* ── 2. Days ── */}
        {allVariants.length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-2">Add subjects in the previous step first.</p>
        ) : timeRows.length === 0 ? (
          <p className="text-xs text-gray-400 text-center py-2">
            {isTutor ? "Add your" : "Add the tutor's"} class times above, then pick the days.
          </p>
        ) : (
          <div className="rounded-xl border border-[#E4DDF2] p-3 sm:p-4 space-y-3">
            <p className="m-0 text-xs font-semibold text-[#2A1650]">2. Days</p>

            {/* same times for all subjects (default) / different per subject */}
            {allVariants.length > 1 && (
              <div className="grid sm:grid-cols-2 gap-2" role="radiogroup" aria-label="Schedule type">
                {[
                  { same: true, title: `Same times for all ${allVariants.length} subjects`, hint: "One schedule, used for every subject" },
                  { same: false, title: "Different times per subject", hint: "Set each subject separately" },
                ].map((o) => {
                  const on = form.sameSchedule === o.same;
                  return (
                    <button
                      key={String(o.same)}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => {
                        if (o.same && !form.sameSchedule && form.schedulesDiffer(variantIds)) setAskShared(true);
                        else form.handleSetSameSchedule(o.same, variantIds, activeId);
                      }}
                      className={`text-left rounded-xl border px-3 py-2.5 transition-colors ${
                        on ? "border-[#6D35D9] bg-[#F4F1FA]" : "border-[#E4DDF2] bg-white hover:border-[#CBB9F0]"
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm font-semibold text-[#2A1650]">
                        <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${on ? "border-[#6D35D9]" : "border-gray-300"}`}>
                          {on && <span className="w-2 h-2 rounded-full bg-[#6D35D9]" />}
                        </span>
                        {o.title}
                      </span>
                      <span className="block mt-0.5 ml-6 text-xs text-gray-500">{o.hint}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Subject tabs (only when times differ per subject) */}
            {!form.sameSchedule && (
              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Subject">
                {allVariants.map((v) => {
                  const on = v.variantId === activeId;
                  const n = form.slotCount(v.variantId);
                  return (
                    <button
                      key={v.variantId}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      onClick={() => form.setScheduleVariantId(v.variantId)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-full border font-semibold transition-colors ${
                        on
                          ? "bg-[#6D35D9] border-[#6D35D9] text-white"
                          : "bg-white border-[#E4DDF2] text-[#655B7E] hover:border-[#6D35D9] hover:text-[#6D35D9]"
                      }`}
                    >
                      {v.label}
                      <span className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] inline-flex items-center justify-center ${
                        on ? "bg-white/25 text-white" : n > 0 ? "bg-[#EDE6FB] text-[#6D35D9]" : "bg-red-50 text-red-500"
                      }`}>
                        {n}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Quick fill */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-gray-500 mr-1">Quick fill:</span>
              {QUICK_FILLS.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => { form.handleFillAllRows(gridKey, q.days); form.clearFieldError("slots"); }}
                  className={`${pill} text-[#6D35D9] bg-[#F4F1FA] hover:bg-[#EDE6FB]`}
                >
                  {q.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => { form.handleFillAllRows(gridKey, []); form.clearFieldError("slots"); }}
                className={`${pill} bg-white border border-[#E4DDF2] text-gray-500 hover:text-red-500 hover:border-red-200`}
              >
                Clear
              </button>
            </div>
            <p className="m-0 text-[11px] text-gray-500">
              Tip: tap a <b>day</b> to switch it on or off for every time (e.g. Every day, then tap FRI to remove Friday).
              Tap <b>All</b> on a row to do the same for one time.
            </p>

            <ScheduleGrid form={form} gridKey={gridKey} gridLabel={gridLabel} />

            <div className="flex flex-wrap items-center gap-1.5">
              {!form.sameSchedule && others.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    form.handleCopySchedule(activeId, others);
                    form.clearFieldError("slots");
                    toast.success("Schedule copied to all subjects");
                  }}
                  className={`${pill} text-[#6D35D9] bg-[#F4F1FA] hover:bg-[#EDE6FB]`}
                >
                  Copy this schedule to all subjects
                </button>
              )}
              <span className="text-[11px] text-gray-500 ml-auto">
                {gridSlots} class{gridSlots === 1 ? "" : "es"} a week for {gridLabel}
                {allVariants.length > 1 && ` · ${totalSlots} slots in total`}
              </span>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={askShared}
        title="Use one schedule for all subjects?"
        message={`The subjects have different times. The times of "${active?.label ?? "this subject"}" will replace the times of the other subjects.`}
        confirmLabel="Use these times"
        confirmVariant="warning"
        onConfirm={() => {
          form.handleSetSameSchedule(true, variantIds, activeId);
          setAskShared(false);
        }}
        onClose={() => setAskShared(false)}
      />
    </FormSection>
  );
}
