import type { MyFacultyProfile } from "../../../api/faculty.api";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

/** What happened to the tutor's last subject, fee or time change */
export default function ProfileNotices({ profile }: { profile: MyFacultyProfile }) {
  return (
    <>
      {profile.changeRejectionReason && (
        <p className="text-sm rounded-xl border px-4 py-3 bg-red-50 text-red-700 border-red-200">
          The admin did not approve your last change: {profile.changeRejectionReason}. Your live profile is unchanged.
        </p>
      )}
      {profile.pendingChange && (
        <p className="text-sm rounded-xl border px-4 py-3 bg-amber-50 text-amber-800 border-amber-200">
          Your subject, fee or class time changes (sent {fmtDate(profile.pendingChange.submittedAt)}) are waiting for
          admin approval. Students see your current details until then.
        </p>
      )}
    </>
  );
}
