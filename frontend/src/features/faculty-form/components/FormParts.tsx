import type { ReactNode } from "react";

/** A labelled input: label, optional hint, error text under it. */
export function FormField({
  label,
  hint,
  error,
  required,
  optional,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  /** coral * after the label */
  required?: boolean;
  /** small "Optional" tag after the label */
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-[#FF6B5E] ml-0.5" aria-hidden>*</span>}
        {optional && (
          <span className="ml-1.5 px-1.5 py-0.5 rounded-md bg-[#F4F1FA] text-[10px] font-semibold uppercase tracking-wide text-[#6D35D9] align-middle">
            Optional
          </span>
        )}
      </label>
      {hint && <p className="text-xs text-gray-400">{hint}</p>}
      {children}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

/** A group of fields inside a step. The wizard stepper already shows the step title, so no title here. */
export function FormSection({ children }: { children: ReactNode }) {
  return <div className="space-y-3">{children}</div>;
}

/** Summary-step card with an Edit button that jumps back to its step */
export function SummaryCard({
  title,
  onEdit,
  changed = false,
  children,
}: {
  title: string;
  onEdit: () => void;
  /** edit mode: something in this card differs from the saved faculty */
  changed?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[#E4DDF2] bg-[#FAF8FE] p-4">
      <div className="flex items-center justify-between gap-3 mb-2.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#2A1650]/70">
          {title}
          {changed && (
            <span className="ml-2 px-1.5 py-0.5 rounded-md bg-[#FFE3DF] text-[10px] font-bold tracking-wide text-[#C8372D] align-middle">
              CHANGED
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={onEdit}
          className="h-7 px-3 rounded-full bg-white border border-[#E4DDF2] text-xs font-semibold text-[#6D35D9] hover:bg-[#F4F1FA] cursor-pointer"
        >
          Edit
        </button>
      </div>
      {children}
    </div>
  );
}
