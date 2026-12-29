import type { ReactNode } from "react";

/** The modal the faculty form wizard sits in: title, close button, and a body that owns its scroll. */
export default function FacultyFormFrame({
  title,
  busy,
  onClose,
  children,
}: {
  title: string;
  /** saving or uploading: the modal cannot be closed */
  busy: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const close = busy ? undefined : onClose;
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={close} />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative w-full max-w-2xl mx-3 sm:mx-4 bg-white rounded-2xl shadow-xl flex flex-col max-h-[92dvh]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#EFE9FA] px-4 sm:px-6 py-4">
          <h2 className="text-base font-semibold text-[#2A1650]">{title}</h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="w-9 h-9 -mr-2 rounded-full flex items-center justify-center text-gray-400 hover:text-[#6D35D9] hover:bg-[#F4F1FA] cursor-pointer"
          >
            <svg className="w-5 h-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
