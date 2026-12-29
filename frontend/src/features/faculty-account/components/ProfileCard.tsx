import type { ReactNode } from "react";

/** One section of the tutor's profile, in the same card style as the admin faculty page */
export default function ProfileCard({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-[#E4DDF2] shadow-[0_12px_32px_-22px_rgba(42,22,80,0.35)] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-4 border-b border-[#EFE9FA] bg-[#FAF8FE]">
        <h2 className="text-base font-semibold text-[#2A1650]">{title}</h2>
        {aside}
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </section>
  );
}
