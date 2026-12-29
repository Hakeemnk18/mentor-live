import { useSearchParams } from "react-router-dom";
import AdminPageContainer from "../../../shared/components/AdminPageContainer";
import { AdminPageActions } from "../components/AdminPageActions";
import ProfileChangesTab from "../components/profile-changes/ProfileChangesTab";
import NewApplicationsTab from "../components/requests/NewApplicationsTab";
import { AdminTabs } from "../components/ui";
import { useProfileChanges } from "../hooks/useProfileChanges";

type Tab = "applications" | "changes";

/** Everything from faculty that waits for the admin: new sign-ups, and edits by approved tutors. */
export default function FacultyRequestsPage() {
  // the tab is in the address, so other pages can link straight to it
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get("tab") === "changes" ? "changes" : "applications";
  const waiting = useProfileChanges().data?.length ?? 0;

  return (
    <AdminPageContainer>
      <AdminPageActions title="Faculty requests" actions={[]} />

      <AdminTabs<Tab>
        label="Type of request"
        className="mb-4"
        value={tab}
        onChange={(value) => setParams(value === "changes" ? { tab: value } : {}, { replace: true })}
        tabs={[
          { value: "applications", label: "New applications" },
          { value: "changes", label: waiting ? `Profile changes (${waiting})` : "Profile changes" },
        ]}
      />

      {tab === "changes" ? <ProfileChangesTab /> : <NewApplicationsTab />}
    </AdminPageContainer>
  );
}
