import { useState } from "react";
import toast from "react-hot-toast";
import { approveProfileChange, rejectProfileChange, type ProfileChangeRequest } from "../../../../api/faculty.api";
import { handleApiError } from "../../../../shared/utils/handle.api.error";
import { AdminButton, AdminField, AdminModal, adminInputCls } from "../ui";
import ChangeSections from "./ChangeSections";

/**
 * One tutor's whole change on one screen. Approve makes all of it live; reject asks for a reason
 * in the same window and leaves the profile as it is.
 */
export default function ProfileChangeReviewModal({
  request,
  onClose,
  onDone,
}: {
  request: ProfileChangeRequest;
  onClose: () => void;
  /** after a decision was saved, or when the list is out of date */
  onDone: () => void;
}) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const decide = async (action: () => Promise<unknown>, message: string) => {
    try {
      setBusy(true);
      await action();
      toast.success(message);
      onDone();
    } catch (err) {
      handleApiError(err);
      // the request or the timetable changed meanwhile: go back to a fresh list
      if ((err as { response?: { status?: number } }).response?.status === 409) onDone();
    } finally {
      setBusy(false);
    }
  };

  const approve = () => decide(() => approveProfileChange(request.facultyId, request.submittedAt), `${request.name}'s changes are live`);

  const reject = () => {
    if (reason.trim().length < 5) {
      toast.error("Please write a reason (at least 5 characters)");
      return;
    }
    decide(() => rejectProfileChange(request.facultyId, request.submittedAt, reason.trim()), `${request.name}'s changes were rejected`);
  };

  return (
    <AdminModal
      open
      size="lg"
      onClose={() => {
        if (!busy) onClose();
      }}
      title={rejecting ? `Reject ${request.name}'s changes` : `${request.name}: changes to review`}
      description={rejecting ? "The current profile stays live. The tutor gets this reason by email." : undefined}
      footer={
        rejecting ? (
          <>
            <AdminButton variant="outline" onClick={() => setRejecting(false)} disabled={busy}>
              Back
            </AdminButton>
            <AdminButton variant="danger" onClick={reject} loading={busy}>
              Reject changes
            </AdminButton>
          </>
        ) : (
          <>
            <AdminButton variant="outline" onClick={() => setRejecting(true)} disabled={busy}>
              Reject
            </AdminButton>
            <AdminButton variant="success" onClick={approve} loading={busy}>
              Approve all
            </AdminButton>
          </>
        )
      }
    >
      {rejecting ? (
        <AdminField label="Reason" required hint="at least 5 characters">
          <textarea
            className={adminInputCls()}
            rows={4}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Please keep the Saturday classes for now"
          />
        </AdminField>
      ) : (
        <ChangeSections lines={request.lines} />
      )}
    </AdminModal>
  );
}
