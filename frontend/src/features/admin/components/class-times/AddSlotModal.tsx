import { useState } from "react";
import toast from "react-hot-toast";
import { addFacultySlotIST } from "../../../../api/faculty.api";
import TimeInput from "../../../../shared/components/TimeInput";
import type { TimeSlot } from "../../../../shared/types/faculty.types";
import { DAY_LONG, DAY_SHORT, WEEKDAYS, dayOrder, formatSlotDayTime, type Weekday } from "../../../../shared/utils/day.utils";
import { handleApiError } from "../../../../shared/utils/handle.api.error";
import { toMinutesSinceMidnight } from "../../../../shared/utils/time.utils";
import { AdminButton, AdminModal } from "../ui";

/** The first saved class of this subject that a new time would collide with (1 hour apart, same day) */
const findOverlap = (slots: TimeSlot[], time: string, days: Weekday[]) => {
  const mins = toMinutesSinceMidnight(time) ?? 0;
  return slots.find((s) => {
    const other = toMinutesSinceMidnight(s.time) ?? Infinity;
    return days.includes(s.day as Weekday) && (s.isAvailable || other === mins) && Math.abs(other - mins) < 60;
  });
};

/** Adds one class time on one or more days to a subject */
export default function AddSlotModal({
  facultyId,
  variantId,
  subjectLabel,
  slots,
  onClose,
  onAdded,
}: {
  facultyId: string;
  variantId: string;
  subjectLabel: string;
  /** saved slots of this subject */
  slots: TimeSlot[];
  onClose: () => void;
  onAdded: () => Promise<void>;
}) {
  const [time, setTime] = useState("");
  const [days, setDays] = useState<Weekday[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const allDays = days.length === WEEKDAYS.length;

  const pick = (next: Weekday[]) => {
    setDays([...next].sort((a, b) => dayOrder(a) - dayOrder(b)));
    setError("");
  };

  const add = async () => {
    if (!time || days.length === 0) return setError("Pick a time and at least one day");
    const overlap = findOverlap(slots, time, days);
    if (overlap) {
      const existing = formatSlotDayTime(overlap.day, overlap.time);
      return setError(`Overlaps with ${existing}. Classes on the same day must be at least 1 hour apart.`);
    }
    try {
      setBusy(true);
      await addFacultySlotIST(facultyId, { time, days, variantId });
      toast.success(days.length === 1 ? "Slot added" : `${days.length} slots added`);
      await onAdded();
      onClose();
    } catch (err) {
      handleApiError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminModal
      open
      size="md"
      title="Add class time"
      description={subjectLabel}
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <>
          <AdminButton variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </AdminButton>
          <AdminButton onClick={add} loading={busy}>
            {days.length > 1 ? `Add ${days.length} slots` : "Add slot"}
          </AdminButton>
        </>
      }
    >
      <div className="space-y-4">
        <div className="space-y-1">
          <span className="text-xs font-medium text-gray-500">Time</span>
          <TimeInput value={time} onChange={(v) => { setTime(v); setError(""); }} hasError={!!error} />
        </div>
        <div className="space-y-1">
          <span className="text-xs font-medium text-gray-500">Days</span>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAYS.map((d) => {
              const on = days.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  title={DAY_LONG[d]}
                  onClick={() => pick(on ? days.filter((x) => x !== d) : [...days, d])}
                  className={`w-11 h-8 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    on ? "bg-[#6D35D9] text-white border-[#6D35D9]" : "bg-white text-[#655B7E] border-[#E4DDF2]"
                  }`}
                >
                  {DAY_SHORT[d]}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => pick(allDays ? [] : [...WEEKDAYS])}
              className="h-8 px-3 rounded-full text-xs font-semibold text-[#6D35D9] bg-[#F4F1FA] cursor-pointer"
            >
              {allDays ? "Clear" : "Every day"}
            </button>
          </div>
        </div>
        {error && <p className="m-0 text-xs text-red-500">{error}</p>}
      </div>
    </AdminModal>
  );
}
