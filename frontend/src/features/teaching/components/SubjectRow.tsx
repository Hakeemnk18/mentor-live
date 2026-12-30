import { AdminBadge, AdminButton } from "../../admin/components/ui";
import type { TeachingSubject } from "../types";
import { describeWeek } from "../utils/week";

/** One subject: name, fee, a short line of class times and its own buttons */
export default function SubjectRow({
  subject,
  busy,
  onFee,
  onTimes,
  onRemove,
  onUndo,
}: {
  subject: TeachingSubject;
  busy: boolean;
  onFee: () => void;
  onTimes?: () => void;
  onRemove: () => void;
  /** take back what is waiting for approval */
  onUndo?: () => void;
}) {
  const { status, nextPrice, timesWaiting } = subject;
  const lines = describeWeek(subject.slots.filter((s) => s.tone !== "blocked" && (status === "removing" || s.tone !== "removing")));
  const waiting = status !== "live" || nextPrice !== undefined || timesWaiting;

  return (
    <li className="p-3 sm:px-4 flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
      <div className="min-w-0 flex-1 flex flex-col gap-1">
        <p className="m-0 flex flex-wrap items-center gap-2 text-sm text-[#2A1650]">
          <b className="font-semibold">{subject.label}</b>
          <span className="font-semibold whitespace-nowrap">
            ₹{subject.price}
            <span className="text-xs font-normal text-gray-400">/hr</span>
          </span>
          {status === "new" && <AdminBadge tone="warning">New, waiting</AdminBadge>}
          {status === "removing" && <AdminBadge tone="danger">Removal waiting</AdminBadge>}
          {nextPrice !== undefined && <AdminBadge tone="warning">₹{nextPrice} waiting</AdminBadge>}
          {timesWaiting && status === "live" && <AdminBadge tone="warning">New times waiting</AdminBadge>}
        </p>
        <p className="m-0 text-xs text-gray-500">{lines.length > 0 ? lines.join("  |  ") : "No open class times"}</p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        {status !== "removing" && (
          <>
            <AdminButton size="sm" variant="soft" onClick={onFee} disabled={busy}>
              Change fee
            </AdminButton>
            {onTimes && (
              <AdminButton size="sm" variant="soft" onClick={onTimes} disabled={busy}>
                Change times
              </AdminButton>
            )}
          </>
        )}
        {waiting && onUndo && (
          <AdminButton size="sm" variant="outline" onClick={onUndo} disabled={busy}>
            {status === "new" ? "Cancel request" : status === "removing" ? "Keep subject" : "Undo change"}
          </AdminButton>
        )}
        {status === "live" && (
          <button
            type="button"
            onClick={onRemove}
            disabled={busy}
            className="h-8 px-3 rounded-full text-xs font-semibold text-[#C8372D] hover:bg-[#FFE3DF] cursor-pointer disabled:opacity-40"
          >
            Remove
          </button>
        )}
      </div>
    </li>
  );
}
