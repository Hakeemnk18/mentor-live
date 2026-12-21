import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import AdminPageContainer from "../../../shared/components/AdminPageContainer";
import Pagination from "../../../shared/components/Pagination";
import { AdminTable } from "../components/AdminTable";
import type { Column } from "../components/AdminTable";
import { AdminPageActions } from "../components/AdminPageActions";
import ConfirmModal from "../components/ConfirmModal";
import FeeChangesPanel from "../components/FeeChangesPanel";
import {
  AdminBadge,
  AdminButton,
  AdminField,
  AdminFilter,
  AdminFilterBar,
  AdminModal,
  AdminPageSize,
  AdminSearchInput,
  AdminTabs,
  adminInputCls,
} from "../components/ui";
import {
  approveFacultyRequest,
  getFacultyRequests,
  rejectFacultyRequest,
} from "../../../api/faculty.api";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import type {
  FacultyRequestCounts,
  FacultyRequestRow,
  FacultyRequestStatus,
} from "../../../shared/types/faculty.types";

type TabValue = FacultyRequestStatus | "all";

const STATUS_LABEL: Record<FacultyRequestStatus, { label: string; tone: "warning" | "success" | "danger" }> = {
  pending: { label: "Pending", tone: "warning" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
};

const fmtDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "—";

/** Admin "Faculty requests": every tutor sign-up, with accept and reject for pending ones. */
export default function FacultyRequestsPage() {
  const navigate = useNavigate();

  const [tab, setTab] = useState<TabValue>("pending");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [rows, setRows] = useState<FacultyRequestRow[]>([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<FacultyRequestCounts>({ pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);

  const [approveRow, setApproveRow] = useState<FacultyRequestRow | null>(null);
  const [rejectRow, setRejectRow] = useState<FacultyRequestRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busy, setBusy] = useState(false);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getFacultyRequests({
        status: tab,
        search: search || undefined,
        page,
        limit,
      });
      setRows(res.data);
      setTotal(res.total);
      setCounts(res.counts);
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoading(false);
    }
  }, [tab, search, page, limit]);

  useEffect(() => {
    load();
  }, [load]);

  const doApprove = async () => {
    if (!approveRow) return;
    try {
      setBusy(true);
      await approveFacultyRequest(approveRow.id);
      toast.success(`${approveRow.name} is now live on the website`);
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
      await rejectFacultyRequest(rejectRow.id, reason);
      toast.success(`${rejectRow.name}'s request was rejected`);
      setRejectRow(null);
      setRejectReason("");
      load();
    } catch (err) {
      handleApiError(err);
    } finally {
      setBusy(false);
    }
  };

  const columns: Column<FacultyRequestRow>[] = [
    {
      key: "name",
      label: "Faculty",
      render: (r) => (
        <div className="flex items-center gap-3">
          <img
            src={r.image?.url}
            alt={r.name}
            className="w-14 aspect-[7/5] h-auto max-w-none shrink-0 rounded-lg object-cover border border-[#E4DDF2]"
          />
          <span className="font-medium">{r.name}</span>
        </div>
      ),
    },
    {
      key: "contact",
      label: "Contact",
      render: (r) => (
        <div className="text-xs text-[#655B7E] space-y-0.5">
          <div>{r.contactPhone ?? "—"}</div>
          <div>{r.contactEmail ?? "—"}</div>
        </div>
      ),
    },
    {
      key: "qualifications",
      label: "Qualifications",
      render: (r) => r.qualifications.join(", ") || "—",
    },
    {
      key: "submitted",
      label: "Submitted",
      render: (r) => fmtDate(r.submittedAt),
    },
    {
      key: "status",
      label: "Status",
      render: (r) => {
        const s = STATUS_LABEL[r.status];
        return (
          <div className="space-y-1">
            <AdminBadge tone={s.tone}>{s.label}</AdminBadge>
            {r.status === "rejected" && r.rejectionReason && (
              <p className="text-xs text-[#655B7E] max-w-[220px]">{r.rejectionReason}</p>
            )}
          </div>
        );
      },
    },
    {
      key: "review",
      label: "Review",
      render: (r) =>
        r.status !== "pending" ? null : (
          <div className="flex gap-2 justify-end" onClick={(e) => e.stopPropagation()}>
            <AdminButton size="sm" variant="success" onClick={() => setApproveRow(r)}>
              Accept
            </AdminButton>
            <AdminButton
              size="sm"
              variant="danger"
              onClick={() => {
                setRejectRow(r);
                setRejectReason("");
              }}
            >
              Reject
            </AdminButton>
          </div>
        ),
    },
  ];

  return (
    <AdminPageContainer>
      <AdminPageActions title="Faculty requests" actions={[]} />

      <FeeChangesPanel />

      <div className="mb-4">
        <AdminTabs<TabValue>
          label="Request status"
          value={tab}
          onChange={(v) => {
            setPage(1);
            setTab(v);
          }}
          tabs={[
            { value: "pending", label: `Pending (${counts.pending})` },
            { value: "approved", label: `Approved (${counts.approved})` },
            { value: "rejected", label: `Rejected (${counts.rejected})` },
            { value: "all", label: "All" },
          ]}
        />
      </div>

      <AdminFilterBar
        canClear={!!search}
        onClear={() => {
          setSearch("");
          setPage(1);
        }}
      >
        <AdminFilter label="Search" wide>
          <AdminSearchInput
            value={search}
            onChange={(v) => {
              setPage(1);
              setSearch(v);
            }}
            placeholder="Search by name…"
          />
        </AdminFilter>
        <AdminFilter label="Rows per page" width="sm:w-32">
          <AdminPageSize
            value={limit}
            onChange={(n) => {
              setPage(1);
              setLimit(n);
            }}
          />
        </AdminFilter>
      </AdminFilterBar>

      <AdminTable
        loading={loading}
        data={rows}
        columns={columns}
        actions={[{ label: "View", onClick: (row) => navigate(`/admin/faculty/${row.id}`) }]}
        getRowId={(row) => row.id}
      />

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      <ConfirmModal
        open={!!approveRow}
        title={`Accept ${approveRow?.name ?? ""}?`}
        message="This faculty will appear on the website and students can book their classes."
        confirmLabel="Accept"
        loading={busy}
        onConfirm={doApprove}
        onClose={() => setApproveRow(null)}
      />

      <AdminModal
        open={!!rejectRow}
        onClose={() => {
          if (!busy) setRejectRow(null);
        }}
        title={`Reject ${rejectRow?.name ?? ""}`}
        description="The tutor gets this reason by email and can apply again."
        footer={
          <>
            <AdminButton variant="outline" onClick={() => setRejectRow(null)} disabled={busy}>
              Cancel
            </AdminButton>
            <AdminButton variant="danger" onClick={doReject} loading={busy}>
              Reject request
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
            placeholder="e.g. Please upload a clearer profile photo"
          />
        </AdminField>
      </AdminModal>
    </AdminPageContainer>
  );
}
