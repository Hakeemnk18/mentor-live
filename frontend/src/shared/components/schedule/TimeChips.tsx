import { formatTimeAMPM } from "../../utils/time.utils";

/** The added class times, each with a remove button */
export default function TimeChips({ times, onRemove }: { times: string[]; onRemove: (time: string) => void }) {
  if (times.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {times.map((time) => (
        <span key={time} className="inline-flex items-center gap-1 pl-2.5 pr-1 h-7 rounded-full bg-[#F4F1FA] text-xs font-semibold text-[#2A1650]">
          {formatTimeAMPM(time)}
          <button
            type="button"
            onClick={() => onRemove(time)}
            className="w-5 h-5 rounded-full text-gray-400 hover:text-red-500 hover:bg-white leading-none cursor-pointer"
            aria-label={`Remove ${formatTimeAMPM(time)}`}
            title="Remove this time"
          >
            ×
          </button>
        </span>
      ))}
    </div>
  );
}
