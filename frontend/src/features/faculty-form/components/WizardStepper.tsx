/** Step indicator: a progress bar on phones, a full stepper on tablets and laptops. Going back is always allowed. */
export function WizardStepper({
  steps,
  step,
  onGo,
}: {
  steps: { title: string; hint: string }[];
  step: number;
  onGo: (i: number) => void;
}) {
  return (
    <div className="px-4 sm:px-6 pt-4 pb-3 border-b border-[#EFE9FA]">
      {/* phones: compact */}
      <div className="sm:hidden">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold text-[#2A1650]">{steps[step].title}</p>
          <span className="text-xs text-gray-400 shrink-0">
            Step {step + 1} of {steps.length}
          </span>
        </div>
        <p className="text-xs text-gray-500 mt-0.5">{steps[step].hint}</p>
        <div className="mt-2.5 h-1.5 rounded-full bg-[#FFE3DF] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#FF6B5E] transition-[width] duration-300"
            style={{ width: `${((step + 1) / steps.length) * 100}%` }}
          />
        </div>
      </div>

      {/* tablet & laptop: full stepper */}
      <ol className="hidden sm:flex items-start">
        {steps.map((st, i) => {
          const done = i < step;
          const current = i === step;
          return (
            <li key={st.title} className="relative flex-1">
              {i > 0 && (
                <span
                  aria-hidden
                  className={`absolute top-[11px] right-1/2 w-full h-0.5 transition-colors ${i <= step ? "bg-[#FF6B5E]" : "bg-[#E4DDF2]"}`}
                />
              )}
              <button
                type="button"
                onClick={() => onGo(i)}
                aria-current={current ? "step" : undefined}
                aria-label={`Go to ${st.title}`}
                className="group relative z-[1] w-full flex flex-col items-center cursor-pointer focus:outline-none"
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200 group-focus-visible:ring-4 group-focus-visible:ring-[#6D35D9]/20 ${
                    current
                      ? "bg-[#FF6B5E] ring-4 ring-[#FFE3DF]"
                      : done
                        ? "bg-[#FF6B5E] group-hover:bg-[#F25445]"
                        : "bg-white border-2 border-[#E4DDF2] group-hover:border-[#FFB3AB]"
                  }`}
                >
                  {done ? (
                    <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M4.5 10.5l3.5 3.5 7.5-8" />
                    </svg>
                  ) : current ? (
                    <span className="w-2 h-2 rounded-full bg-white" />
                  ) : null}
                </span>
                <span
                  className={`mt-1.5 px-1 text-[11px] font-semibold text-center leading-tight transition-colors ${
                    current ? "text-[#2A1650]" : done ? "text-[#2A1650]/70 group-hover:text-[#2A1650]" : "text-gray-400 group-hover:text-[#2A1650]/70"
                  }`}
                >
                  {st.title}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
