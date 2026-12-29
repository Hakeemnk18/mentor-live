import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { ProfileChangeRequest } from "../../../../api/faculty.api";
import { PROFILE_CHANGES_KEY, useProfileChanges } from "../../hooks/useProfileChanges";
import { AdminButton } from "../ui";
import ProfileChangeReviewModal from "./ProfileChangeReviewModal";
import { summarize } from "./change.utils";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

/** Short list: one row per tutor with a change waiting. Review opens the details. */
export default function ProfileChangesTab() {
  const queryClient = useQueryClient();
  const { data = [], isLoading, isError, refetch } = useProfileChanges();
  const [open, setOpen] = useState<ProfileChangeRequest | null>(null);

  const done = () => {
    setOpen(null);
    queryClient.invalidateQueries({ queryKey: PROFILE_CHANGES_KEY });
  };

  if (isLoading) return <Message>Loading…</Message>;
  if (isError) {
    return (
      <Message>
        Could not load the changes.{" "}
        <button type="button" onClick={() => refetch()} className="font-semibold text-[#6D35D9] cursor-pointer">
          Try again
        </button>
      </Message>
    );
  }
  if (data.length === 0) return <Message>No profile changes are waiting.</Message>;

  return (
    <>
      <ul className="bg-white rounded-2xl border border-[#E4DDF2] divide-y divide-[#F0EBFA]">
        {data.map((request) => (
          <li key={request.facultyId} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="m-0 font-semibold text-[#2A1650]">{request.name}</p>
              <p className="m-0 text-sm text-[#655B7E]">{summarize(request)}</p>
              <p className="m-0 mt-0.5 text-xs text-gray-400">Sent {fmtDate(request.submittedAt)}</p>
            </div>
            <AdminButton size="sm" onClick={() => setOpen(request)} className="shrink-0">
              Review
            </AdminButton>
          </li>
        ))}
      </ul>
      {open && <ProfileChangeReviewModal request={open} onClose={() => setOpen(null)} onDone={done} />}
    </>
  );
}

function Message({ children }: { children: React.ReactNode }) {
  return (
    <p className="bg-white rounded-2xl border border-[#E4DDF2] px-4 py-10 text-center text-sm text-gray-400">{children}</p>
  );
}
