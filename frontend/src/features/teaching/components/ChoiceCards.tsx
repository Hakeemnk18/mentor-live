/** Two or more options as cards, one can be picked */
export default function ChoiceCards<T extends string>({
  label,
  value,
  options,
  onPick,
}: {
  label: string;
  value: T;
  options: { value: T; title: string }[];
  onPick: (value: T) => void;
}) {
  return (
    <div className="grid sm:grid-cols-2 gap-2" role="radiogroup" aria-label={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onPick(o.value)}
            className={`flex items-center gap-2 text-left rounded-xl border px-3 py-2.5 text-sm font-semibold text-[#2A1650] transition-colors cursor-pointer ${
              on ? "border-[#6D35D9] bg-[#F4F1FA]" : "border-[#E4DDF2] bg-white hover:border-[#CBB9F0]"
            }`}
          >
            <span
              className={`w-4 h-4 shrink-0 rounded-full border-2 flex items-center justify-center ${on ? "border-[#6D35D9]" : "border-gray-300"}`}
              aria-hidden
            >
              {on && <span className="w-2 h-2 rounded-full bg-[#6D35D9]" />}
            </span>
            {o.title}
          </button>
        );
      })}
    </div>
  );
}
