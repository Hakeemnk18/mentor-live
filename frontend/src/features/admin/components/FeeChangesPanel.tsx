import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import ConfirmModal from "./ConfirmModal";
import { AdminButton, AdminField, AdminModal, adminInputCls } from "./ui";
import {
  approveFeeChange,
  getFeeChanges,
  rejectFeeChange,
  type FeeChangeRequest,
} from "../../../api/faculty.api";
import { handleApiError } from "../../../shared/utils/handle.api.error";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

/**
 * Admin queue for fee changes a tutor sent after approval. Shows nothing when the queue is empty.
 * Approve applies the new fees; reject keeps the old fees and tells the tutor why.
 */
export default function FeeChangesPanel() {
  const [items, setItems] = useState<FeeChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [approveRow, setApproveRow] = useState<FeeChangeRequest | null>(null);
  const [rejectRow, setRejectRow] = useState<FeeChangeRequest | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await getFeeChanges());
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const doApprove = async () => {
    if (!approveRow) return;
    try {
      setBusy(true);
      await approveFeeChange(approveRow.facultyId);
      toast.success(`${approveRow.name}'s new fees are live`);
      setApproveRow(null);
      load();
    } catch (err) {
      handleApiError(err);
    } finally {
      setBusy(false);
    }
  };

  const doReject = async () => {
    if (!rejectRow) return;
    const reason = rejectReason.trim();
    if (reason.length < 5) {
      toast.error("Please write a reason (at least 5 characters)");
      return;
    }
    try {
      setBusy(true);
      await rejectFeeChange(rejectRow.facultyId, reason);
      toast.success(`${rejectRow.name}'s fee change was rejected`);
      setRejectRow(null);
      setRejectReason("");
      load();
    } catch (err) {
      handleApiError(err);
    } finally {
      setBusy(false);
    }
  };

  if (loading || items.length === 0) return null;

  return (
    <section className="mb-6 rounded-2xl border border-[#F3D9D5] bg-[#FFF8F6] p-4 space-y-4">
      <header>
        <h2 className="text-sm font-semibold text-[#2A1650]">Fee changes waiting for approval ({items.length})</h2>
        <p className="text-xs text-[#655B7E]">
          Tutors can change their own fees, but the new fees stay pending until you approve them here.
        </p>
      </header>

      {items.map((item) => (
        <article key={item.facultyId} className="rounded-xl border border-[#EFE9FA] bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-medium text-[#2A1650]">{item.name}</p>
              <p className="text-xs text-[#655B7E]">Sent {fmtDate(item.submittedAt)}</p>
            </div>
            <div className="flex gap-2">
              <AdminButton size="sm" variant="success" onClick={() => setApproveRow(item)}>
                Approve
              </AdminButton>
              <AdminButton
                size="sm"
                variant="danger"
                onClick={() => {
                  setRejectRow(item);
                  setRejectReason("");
                }}
              >
                Reject
              </AdminButton>
            </div>
          </div>
          <ul className="divide-y divide-[#F0EBFA] text-sm">
            {item.lines.map((line) => (
              <li key={line.variantId} className="flex items-center justify-between gap-3 py-1.5">
                <span className="text-[#2A1650]">
                  {line.subjectName} <span className="text-gray-400">· {line.className} · {line.syllabusName}</span>
                </span>
                <span className="whitespace-nowrap text-[#655B7E]">
                  ₹{line.oldPrice} → <strong className="text-[#2A1650]">₹{line.newPrice}</strong>
                </span>
              </li>
            ))}
          </ul>
        </article>
      ))}

      <ConfirmModal
        open={!!approveRow}
        title={`Approve new fees for ${approveRow?.name ?? ""}?`}
        message="The new fees go live on the website straight away."
        confirmLabel="Approve"
        loading={busy}
        onConfirm={doApprove}
        onClose={() => setApproveRow(null)}
      />

      <AdminModal
        open={!!rejectRow}
        onClose={() => {
          if (!busy) setRejectRow(null);
        }}
        title={`Reject fee change for ${rejectRow?.name ?? ""}`}
        description="The old fees stay live. The tutor sees this reason on their profile."
        footer={
          <>
            <AdminButton variant="outline" onClick={() => setRejectRow(null)} disabled={busy}>
              Cancel
            </AdminButton>
            <AdminButton variant="danger" onClick={doReject} loading={busy}>
              Reject fee change
            </AdminButton>
          </>
        }
      >
        <AdminField label="Reason" required hint="at least 5 characters">
          <textarea
            className={adminInputCls()}
            rows={4}
            maxLength={500}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. Please keep the fee for this class at the current amount"
          />
        </AdminField>
      </AdminModal>
    </section>
  );
}
