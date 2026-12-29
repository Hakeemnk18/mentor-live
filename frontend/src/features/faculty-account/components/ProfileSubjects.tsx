import type { MyFacultyProfile } from "../../../api/faculty.api";
import { AdminBadge } from "../../admin/components/ui";
import { allSubjects } from "../utils/profile.data";
import ProfileCard from "./ProfileCard";

/** Subjects and fees. Anything waiting for admin approval is marked. */
export default function ProfileSubjects({ profile }: { profile: MyFacultyProfile }) {
  const pending = profile.pendingChange;
  const newFee = new Map((pending?.prices ?? []).map((p) => [p.variantId, p.price]));
  const removed = new Set(pending?.removedVariantIds ?? []);
  const added = new Set((pending?.addedSubjects ?? []).map((s) => s.id));

  return (
    <ProfileCard title="Subjects & fees">
      <ul className="divide-y divide-[#F0EBFA] rounded-xl border border-[#EFE9FA]">
        {allSubjects(profile).map((s) => {
          const next = newFee.get(s.id);
          return (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <span className="text-[#2A1650] min-w-0">
                <b className="font-semibold">{s.subject.name}</b>
                <span className="text-gray-500"> · {s.class.name} · {s.syllabus.name}</span>
              </span>
              <span className="flex items-center gap-2 whitespace-nowrap">
                <span className="font-semibold text-[#2A1650]">
                  ₹{s.price}
                  <span className="text-xs font-normal text-gray-400">/hr</span>
                </span>
                {next !== undefined && <AdminBadge tone="warning">₹{next} waiting</AdminBadge>}
                {added.has(s.id) && <AdminBadge tone="warning">New, waiting</AdminBadge>}
                {removed.has(s.id) && <AdminBadge tone="danger">Removal waiting</AdminBadge>}
              </span>
            </li>
          );
        })}
      </ul>
    </ProfileCard>
  );
}
