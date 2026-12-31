export type Choice = { id: string; name: string };

const LAYOUTS = {
  /** few long names (syllabus, subject) */
  wide: {
    grid: "grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-2",
    item: "min-h-11 px-3 py-2 rounded-xl text-center font-bold text-[15px] leading-tight break-words",
    ghost: "h-11 rounded-xl",
  },
  /** many short names (class) */
  tile: {
    grid: "grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2",
    item: "min-h-11 px-2 py-2 rounded-xl text-center font-bold text-[15px] leading-tight break-words",
    ghost: "h-11 rounded-xl",
  },
} as const;

const TONES = {
  violet: {
    on: "bg-ml-violet border-ml-violet text-white shadow-[0_12px_22px_-12px_rgba(109,53,217,.8)]",
    off: "bg-white border-ml-line text-ml-ink hover:border-ml-violet",
  },
  coral: {
    on: "bg-ml-coral border-ml-coral text-ml-deep shadow-[0_12px_22px_-12px_rgba(255,107,94,.9)]",
    off: "bg-white border-ml-line text-ml-ink hover:border-ml-coral",
  },
} as const;

type Props<T extends Choice> = {
  legend: string;
  options: readonly T[];
  value: string;
  onChange: (id: T["id"]) => void;
  layout?: keyof typeof LAYOUTS;
  tone?: keyof typeof TONES;
  loading?: boolean;
  /** Shown beside the legend; while set, the group is greyed out and can't be used */
  lockedHint?: string;
  emptyText?: string;
};

/** A question answered by pressing one button (syllabus, class, subject, time…). */
export default function ChoiceGroup<T extends Choice>({
  legend,
  options,
  value,
  onChange,
  layout = "wide",
  tone = "coral",
  loading = false,
  lockedHint,
  emptyText = "Nothing available right now.",
}: Props<T>) {
  const look = LAYOUTS[layout];
  const colours = TONES[tone];

  return (
    <fieldset
      disabled={!!lockedHint}
      className={`m-0 p-0 border-0 min-w-0 flex flex-col transition-opacity duration-300 ${lockedHint ? "opacity-45" : "opacity-100"}`}
    >
      <legend className="text-xs font-extrabold tracking-[0.14em] text-ml-ink mb-2 uppercase">
        {legend}
        {lockedHint && <span className="font-semibold tracking-normal normal-case text-ml-muted"> {lockedHint}</span>}
      </legend>
      {lockedHint || loading ? (
        <div className={look.grid} aria-hidden="true">
          {Array.from({ length: layout === "tile" ? 5 : 4 }, (_, i) => (
            <div key={i} className={`${look.ghost} ${lockedHint ? "border-2 border-ml-line" : "bg-ml-mist animate-pulse"}`} />
          ))}
        </div>
      ) : options.length === 0 ? (
        <p className="m-0 text-sm text-ml-muted">{emptyText}</p>
      ) : (
        <div className={look.grid}>
          {options.map((o) => {
            const on = value === o.id;
            return (
              <button
                key={o.id}
                type="button"
                aria-pressed={on}
                onClick={() => onChange(o.id)}
                className={`border-2 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 ${look.item} ${on ? colours.on : colours.off}`}
              >
                {o.name}
              </button>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
