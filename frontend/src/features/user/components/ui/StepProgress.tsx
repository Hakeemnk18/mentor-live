export type ProgressStep = { label: string; done: boolean; active: boolean };

/** Row of labelled bars showing how far through a short form the student is. */
const StepProgress: React.FC<{ steps: ProgressStep[] }> = ({ steps }) => (
  <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }} aria-hidden="true">
    {steps.map((s) => (
      <div key={s.label} className="flex flex-col gap-2">
        <div className="h-1.5 rounded-md bg-ml-lav overflow-hidden">
          <div
            className="h-full bg-ml-coral rounded-md transition-[width] duration-500"
            style={{ width: s.done ? "100%" : s.active ? "35%" : "0%" }}
          />
        </div>
        <span className={`text-xs font-extrabold tracking-[0.06em] ${s.done ? "text-ml-ink" : "text-[#A39CB5]"}`}>{s.label}</span>
      </div>
    ))}
  </div>
);

export default StepProgress;
