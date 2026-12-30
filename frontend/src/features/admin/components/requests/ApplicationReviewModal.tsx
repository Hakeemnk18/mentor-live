import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { getFacultyById } from "../../../../api/faculty.api";
import type { FacultyData, FacultyRequestRow } from "../../../../shared/types/faculty.types";
import type { Weekday } from "../../../../shared/utils/day.utils";
import { describeWeek } from "../../../teaching/utils/week";
import { AdminButton, AdminModal } from "../ui";

/** Everything a new tutor sent, on one screen, before the admin accepts or rejects it. */
export default function ApplicationReviewModal({
  request,
  onClose,
  onAccept,
  onReject,
}: {
  request: FacultyRequestRow;
  onClose: () => void;
  onAccept: () => void;
  onReject: () => void;
}) {
  const { data, isLoading, isError, refetch } = useQuery<FacultyData>({
    queryKey: ["faculty-application", request.id, request.submittedAt],
    queryFn: () => getFacultyById(request.id),
  });

  return (
    <AdminModal
      open
      size="lg"
      title={request.name}
      description="Check the details, then accept or reject"
      onClose={onClose}
      footer={
        <>
          <AdminButton variant="outline" onClick={onReject}>
            Reject
          </AdminButton>
          <AdminButton variant="success" onClick={onAccept} disabled={!data}>
            Accept
          </AdminButton>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row gap-4">
          {request.image?.url && (
            <img
              src={request.image.url}
              alt={request.name}
              className="w-full sm:w-48 aspect-[7/5] rounded-xl object-cover border border-[#E4DDF2] shrink-0 self-start"
            />
          )}
          <div className="min-w-0 flex flex-col gap-3">
            <Part title="Qualifications">{request.qualifications.join(", ")}</Part>
            <Part title="Mobile">{request.contactPhone ?? "Not added"}</Part>
            <Part title="Email">{request.contactEmail ?? "Not added"}</Part>
          </div>
        </div>

        <Part title="About">
          <span className="whitespace-pre-line">{request.description}</span>
        </Part>

        <Part title="Subjects, fees and class times (India time)">
          {isLoading && <span className="text-gray-400">Loading…</span>}
          {isError && (
            <>
              Could not load the subjects.{" "}
              <button type="button" onClick={() => refetch()} className="font-semibold text-[#6D35D9] cursor-pointer">
                Try again
              </button>
            </>
          )}
          {data && (
            <ul className="m-0 mt-1 p-0 list-none divide-y divide-[#F0EBFA] rounded-xl border border-[#EFE9FA]">
              {data.subjectOffering.map((s) => (
                <li key={s.id} className="p-3 flex flex-col gap-1">
                  <span className="flex flex-wrap justify-between gap-2 font-semibold">
                    {s.subject.name} · {s.class.name} · {s.syllabus.name}
                    <span>₹{s.price}/hr</span>
                  </span>
                  {describeWeek(
                    data.slots.filter((t) => t.variantId === s.id).map((t) => ({ day: t.day as Weekday, time: t.time })),
                  ).map((line) => (
                    <span key={line} className="text-xs text-gray-500">
                      {line}
                    </span>
                  ))}
                </li>
              ))}
            </ul>
          )}
        </Part>
      </div>
    </AdminModal>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-w-0 text-sm text-[#2A1650] break-words">
      <p className="m-0 mb-0.5 text-xs font-semibold text-gray-500">{title}</p>
      {children}
    </div>
  );
}
