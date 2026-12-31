import { useState } from "react";
import { AdminButton, AdminModal } from "../../admin/components/ui";
import type { ClassTime, TeachingSubject } from "../types";
import { NOT_ADDED, timeKey } from "../utils/week";
import WeekEditor from "./WeekEditor";

/** The week of one subject. Nothing here touches another subject. */
export default function TimesModal({
  subject,
  note,
  saving,
  onSave,
  onClose,
}: {
  subject: TeachingSubject;
  note: string;
  saving: boolean;
  onSave: (times: ClassTime[]) => void;
  onClose: () => void;
}) {
  const editable = subject.slots.filter((s) => s.tone === "open" || s.tone === "added");
  const fixed = subject.slots.filter((s) => s.tone === "booked" || s.tone === "blocked");
  const [times, setTimes] = useState<ClassTime[]>(() => editable.map(({ day, time }) => ({ day, time })));
  const [pending, setPending] = useState(false);

  const signature = (list: ClassTime[]) => list.map(timeKey).sort().join();
  const unchanged = signature(times) === signature(editable);
  const empty = times.length + fixed.length === 0;

  return (
    <AdminModal
      open
      size="lg"
      title="Change class times"
      description={`${subject.label} · India time`}
      closeOnBackdrop={false}
      closeOnEsc={false}
      onClose={() => !saving && onClose()}
      footer={
        <>
          <AdminButton variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </AdminButton>
          <AdminButton onClick={() => onSave(times)} loading={saving} disabled={unchanged || empty || pending}>
            Save times
          </AdminButton>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <WeekEditor times={times} fixed={fixed} onChange={setTimes} onPending={setPending} />
        {pending && !unchanged && <p className="m-0 text-xs text-[#8A5A00]">{NOT_ADDED}</p>}
        {empty && <p className="m-0 text-xs text-red-500">Keep at least one class time.</p>}
        <p className="m-0 text-xs text-gray-500">{note}</p>
      </div>
    </AdminModal>
  );
}
