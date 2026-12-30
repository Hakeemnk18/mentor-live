import { useState } from "react";
import toast from "react-hot-toast";
import { setFacultySlotAvailability } from "../../../../api/faculty.api";
import type { TimeSlot } from "../../../../shared/types/faculty.types";
import { formatSlotDayTime } from "../../../../shared/utils/day.utils";
import { handleApiError } from "../../../../shared/utils/handle.api.error";
import { toMinutesSinceMidnight } from "../../../../shared/utils/time.utils";
import { AdminBadge, AdminButton, AdminModal } from "../ui";

/** Another open class of the same subject less than an hour away on the same day */
const findConflict = (slots: TimeSlot[], slot: TimeSlot) => {
  const mins = toMinutesSinceMidnight(slot.time) ?? 0;
  return slots.find(
    (s) =>
      s.id !== slot.id &&
      s.day === slot.day &&
      s.isAvailable &&
      Math.abs((toMinutesSinceMidnight(s.time) ?? Infinity) - mins) < 60
  );
};

/** What the admin can do with one class time: see who is waiting, block or unblock */
export default function SlotActionsModal({
  facultyId,
  slot,
  slots,
  subjectLabel,
  onClose,
  onChanged,
  onViewPool,
}: {
  facultyId: string;
  slot: TimeSlot;
  /** saved slots of the same subject */
  slots: TimeSlot[];
  subjectLabel: string;
  onClose: () => void;
  onChanged: () => Promise<void>;
  onViewPool: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const waiting = slot.pool.length;
  const cannotBlock = slot.isAvailable && waiting > 0;

  const toggle = async () => {
    const conflict = slot.isAvailable ? undefined : findConflict(slots, slot);
    if (conflict) {
      toast.error(`Cannot unblock: overlaps with ${formatSlotDayTime(conflict.day, conflict.time)}`);
      return;
    }
    try {
      setBusy(true);
      await setFacultySlotAvailability(facultyId, slot.id, !slot.isAvailable);
      toast.success(slot.isAvailable ? "Slot blocked" : "Slot unblocked");
      await onChanged();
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
      size="sm"
      title={formatSlotDayTime(slot.day, slot.time)}
      description={subjectLabel}
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <>
          {waiting > 0 && (
            <AdminButton variant="soft" onClick={onViewPool} disabled={busy}>
              View pool
            </AdminButton>
          )}
          <AdminButton
            variant={slot.isAvailable ? "danger" : "success"}
            onClick={toggle}
            loading={busy}
            disabled={cannotBlock}
          >
            {slot.isAvailable ? "Block" : "Unblock"}
          </AdminButton>
        </>
      }
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <AdminBadge tone={slot.isAvailable ? "success" : "danger"}>{slot.isAvailable ? "Available" : "Blocked"}</AdminBadge>
          <span className="text-sm text-[#655B7E]">
            {waiting}/{slot.poolLimit} booked
          </span>
        </div>
        {cannotBlock && <p className="m-0 text-xs text-gray-500">This time has students, so it cannot be blocked.</p>}
      </div>
    </AdminModal>
  );
}
