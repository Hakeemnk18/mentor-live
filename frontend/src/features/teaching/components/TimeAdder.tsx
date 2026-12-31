import { useEffect, useState } from "react";
import TimeInput from "../../../shared/components/TimeInput";
import { formatTimeAMPM } from "../../../shared/utils/time.utils";
import { AdminButton } from "../../admin/components/ui";
import { hourlyStarts } from "../utils/week";

const row = "grid grid-cols-[3rem_1fr] items-center gap-x-2 gap-y-2";
const label = "text-xs font-medium text-gray-600";

/** Start and end time, or one single class. Each has its own button that puts the times in the days table. */
export default function TimeAdder({
  onAdd,
  onPending,
}: {
  /** returns a message when every time is in the table already */
  onAdd: (starts: string[]) => string;
  /** true while a time is typed but not added; pass a stable function */
  onPending?: (pending: boolean) => void;
}) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [one, setOne] = useState("");
  const [error, setError] = useState("");
  /** remounts the inputs so they empty after adding */
  const [round, setRound] = useState({ range: 0, one: 0 });

  const range = hourlyStarts(from, to);
  const badRange = !!from && !!to && range.length === 0;
  const pending = !!from || !!to || !!one;

  useEffect(() => {
    onPending?.(pending);
    return () => onPending?.(false);
  }, [pending, onPending]);

  const addRange = () => {
    const message = onAdd(range);
    setError(message);
    if (message) return;
    setFrom("");
    setTo("");
    setRound((r) => ({ ...r, range: r.range + 1 }));
  };

  const addOne = () => {
    const message = onAdd([one]);
    setError(message);
    if (message) return;
    setOne("");
    setRound((r) => ({ ...r, one: r.one + 1 }));
  };

  return (
    <div className="flex flex-col gap-3">
      <div className={row}>
        <span className={label}>Start</span>
        <div role="group" aria-label="Start time">
          <TimeInput key={`from-${round.range}`} value={from} onChange={(v) => { setFrom(v); setError(""); }} />
        </div>
        <span className={label}>End</span>
        <div role="group" aria-label="End time">
          <TimeInput key={`to-${round.range}`} value={to} onChange={(v) => { setTo(v); setError(""); }} hasError={badRange} />
        </div>
      </div>
      {badRange && (
        <p role="alert" className="m-0 text-xs text-red-500">
          The end time must be at least 1 hour after the start. Check AM and PM.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <AdminButton onClick={addRange} disabled={range.length === 0} className="w-full sm:w-auto">
          {range.length === 0 ? "+ Add these class times" : range.length === 1 ? "+ Add this class" : `+ Add these ${range.length} classes`}
        </AdminButton>
        {range.length > 0 && <span className="text-xs text-gray-500">{range.map(formatTimeAMPM).join(", ")}</span>}
      </div>

      <div className="border-t border-[#EFE9FA] pt-3 flex flex-col gap-2">
        <p className="m-0 text-xs text-gray-500">Or add just one class by its start time</p>
        <div className={row}>
          <span className={label}>Start</span>
          <div role="group" aria-label="Start time of one class">
            <TimeInput key={`one-${round.one}`} value={one} onChange={(v) => { setOne(v); setError(""); }} />
          </div>
        </div>
        <AdminButton variant="soft" onClick={addOne} disabled={!one} className="w-full sm:w-auto sm:self-start">
          + Add one class
        </AdminButton>
      </div>
      {error && <p role="alert" className="m-0 text-xs text-red-500">{error}</p>}
    </div>
  );
}
