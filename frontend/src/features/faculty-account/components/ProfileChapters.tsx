import type { MyChapterClass } from "../../../api/faculty.api";
import { AdminBadge } from "../../admin/components/ui";
import ProfileCard from "./ProfileCard";

/** Chapter-wise classes. The admin manages these, so the tutor only reads them. */
export default function ProfileChapters({ chapters }: { chapters: MyChapterClass[] }) {
  if (chapters.length === 0) return null;
  return (
    <ProfileCard title="Chapter classes" aside={<span className="text-xs text-gray-400">Managed by Mentor Live</span>}>
      <ul className="divide-y divide-[#F0EBFA] rounded-xl border border-[#EFE9FA]">
        {chapters.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span className="text-[#2A1650] min-w-0">{c.name}</span>
            <AdminBadge tone={c.isAvailable ? "success" : "neutral"}>
              {c.isAvailable ? `${c.booked}/${c.poolLimit} booked` : "Closed"}
            </AdminBadge>
          </li>
        ))}
      </ul>
    </ProfileCard>
  );
}
