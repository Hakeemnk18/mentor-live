import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getMyFacultyProfile } from "../../../api/faculty.api";
import { logout } from "../../../shared/utils/logout";
import { useLogout } from "../../auth/hooks/useLogout";
import { AdminBadge, AdminButton } from "../../admin/components/ui";
import EditProfileModal from "../components/EditProfileModal";
import ProfileChapters from "../components/ProfileChapters";
import ProfileNotices from "../components/ProfileNotices";
import ProfileOverview from "../components/ProfileOverview";
import ProfileSubjects from "../components/ProfileSubjects";
import ProfileTimetable from "../components/ProfileTimetable";

const STATUS_LABEL: Record<string, string> = {
  approved: "Live on Mentor Live",
  pending: "Waiting for admin approval",
  rejected: "Needs changes",
};

/** The tutor's own profile: the full read-only view, with the edit form behind "Edit profile". */
export default function ManageProfilePage() {
  const [editing, setEditing] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { mutateAsync: logoutApi, isPending: loggingOut } = useLogout();

  const handleLogout = async () => {
    try {
      await logoutApi();
    } finally {
      logout();
      queryClient.removeQueries({ queryKey: ["my-faculty-profile"] });
      navigate("/faculty-login", { replace: true });
    }
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ["my-faculty-profile"],
    queryFn: getMyFacultyProfile,
    retry: false,
  });

  if (isError) return <Navigate to="/faculty-login" replace />;
  if (isLoading || !data) {
    return <p className="px-6 py-12 text-center text-sm text-gray-400">Loading…</p>;
  }

  return (
    <div className="min-h-dvh bg-[#FAF8FE] px-3 sm:px-4 py-8">
      <div className="mx-auto w-full max-w-3xl space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-bold text-[#2A1650]">My profile</h1>
            <AdminBadge tone={data.status === "approved" ? "success" : "warning"}>
              {STATUS_LABEL[data.status] ?? data.status}
            </AdminBadge>
          </div>
          <div className="flex items-center gap-2">
            <AdminButton size="sm" variant="outline" onClick={handleLogout} disabled={loggingOut}>
              Log out
            </AdminButton>
            <AdminButton size="sm" onClick={() => setEditing(true)}>
              Edit profile
            </AdminButton>
          </div>
        </header>

        <ProfileNotices profile={data} />
        <ProfileOverview profile={data} />
        <ProfileSubjects profile={data} />
        <ProfileTimetable profile={data} />
        <ProfileChapters chapters={data.chapterClasses} />
      </div>

      {editing && <EditProfileModal profile={data} onClose={() => setEditing(false)} />}
    </div>
  );
}
