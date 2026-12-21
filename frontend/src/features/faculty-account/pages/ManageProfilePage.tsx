import { useState, type ReactNode } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  getMyFacultyProfile,
  updateMyFacultyProfile,
  type MyFacultyProfile,
  type MyFacultyUpdatePayload,
} from "../../../api/faculty.api";
import FacultyImageField from "../../admin/components/FacultyImageField";
import { uploadToCloudinary } from "../../../shared/utils/cloudinary";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import { logout } from "../../../shared/utils/logout";
import { useLogout } from "../../auth/hooks/useLogout";

const STATUS_LABEL: Record<string, string> = {
  approved: "Live on Mentor Live",
  pending: "Waiting for admin approval",
  rejected: "Needs changes",
};

const MAX_FEE = 100000;
const DEMO_URL_RE = /^https?:\/\/\S+$/;

const inputCls = (error?: string) =>
  `w-full rounded-xl border px-3 py-2 text-sm text-[#2A1650] bg-white focus:outline-none focus:ring-[3px] focus:ring-[#6D35D9]/20 ${
    error ? "border-red-400" : "border-[#E4DDF2] focus:border-[#6D35D9]"
  }`;

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

/** The tutor's own profile page: read-only view, with an edit form behind the "Edit" button. */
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
    <div className="min-h-dvh bg-[#FAF8FE] px-4 py-10">
      <div className="mx-auto w-full max-w-2xl bg-white rounded-2xl border border-[#EFE9FA] shadow-sm p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-[#2A1650]">{data.name}</h1>
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-full bg-[#F4F1FA] text-xs font-semibold text-[#6D35D9]">
              {STATUS_LABEL[data.status] ?? data.status}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="text-xs font-semibold text-gray-500 hover:text-[#2A1650] disabled:opacity-50"
            >
              Log out
            </button>
          </div>
        </div>

        {data.feeChangeRejectionReason && (
          <Notice tone="danger">
            The admin did not approve your last fee change: {data.feeChangeRejectionReason}. Your live fees are unchanged.
          </Notice>
        )}
        {data.pendingFees.length > 0 && (
          <Notice tone="warning">
            Fee changes are waiting for admin approval
            {data.pendingSince ? ` (sent ${fmtDate(data.pendingSince)})` : ""}. Your current fees stay live until then.
          </Notice>
        )}

        {editing ? (
          <EditProfileForm profile={data} onDone={() => setEditing(false)} onCancel={() => setEditing(false)} />
        ) : (
          <>
            {data.image && (
              <img src={data.image.url} alt="" className="w-40 aspect-[7/5] rounded-lg object-cover border border-[#E4DDF2]" />
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Qualifications</p>
              <p className="text-sm text-[#2A1650]">{data.qualifications.join(" · ")}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">About</p>
              <p className="text-sm text-gray-700">{data.description}</p>
            </div>
            {data.demoClass && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Demo class</p>
                <a href={data.demoClass} target="_blank" rel="noreferrer" className="text-sm text-[#6D35D9] break-all">
                  {data.demoClass}
                </a>
              </div>
            )}
            <SubjectsTable profile={data} />
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-gray-400">To add or remove a subject, please contact us.</p>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="px-4 py-2 rounded-xl bg-[#FF6B5E] text-sm font-semibold text-[#2A1650] hover:brightness-95"
              >
                Edit profile
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Notice({ tone, children }: { tone: "warning" | "danger"; children: ReactNode }) {
  const cls = tone === "danger" ? "bg-red-50 text-red-700 border-red-200" : "bg-amber-50 text-amber-800 border-amber-200";
  return <p className={`text-sm rounded-xl border px-4 py-3 ${cls}`}>{children}</p>;
}

/** Read-only subject list. Shows a pending fee next to the live one when an admin has to approve it. */
function SubjectsTable({ profile }: { profile: MyFacultyProfile }) {
  const pending = new Map(profile.pendingFees.map((p) => [p.variantId, p.price]));
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">Subjects and fees</p>
      <ul className="divide-y divide-[#F0EBFA] rounded-xl border border-[#EFE9FA]">
        {profile.subjects.map((s) => {
          const next = pending.get(s.variantId);
          return (
            <li key={s.variantId} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <span className="text-[#2A1650]">
                {s.subjectName} <span className="text-gray-400">· {s.className} · {s.syllabusName}</span>
              </span>
              <span className="whitespace-nowrap font-semibold text-[#2A1650]">
                ₹{s.price}
                {next !== undefined && next !== s.price && (
                  <span className="ml-2 text-xs font-medium text-amber-700">→ ₹{next} (pending)</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Edit form. Mounted only while editing, so its fields start from the latest profile. */
function EditProfileForm({
  profile,
  onDone,
  onCancel,
}: {
  profile: MyFacultyProfile;
  onDone: () => void;
  onCancel: () => void;
}) {
  const queryClient = useQueryClient();
  const [qualifications, setQualifications] = useState(profile.qualifications.join(", "));
  const [description, setDescription] = useState(profile.description);
  const [demoClass, setDemoClass] = useState(profile.demoClass);
  const [fees, setFees] = useState<Record<string, string>>(
    () => Object.fromEntries(profile.subjects.map((s) => [s.variantId, String(s.price)])),
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(profile.image?.url ?? null);
  const [imageError, setImageError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const validate = () => {
    const e: Record<string, string> = {};
    const quals = qualifications.split(",").map((q) => q.trim()).filter(Boolean);
    if (quals.length === 0) e.qualifications = "Add at least one qualification";
    if (quals.length > 10) e.qualifications = "Use at most 10 qualifications";
    if (description.trim().length < 10) e.description = "Write at least 10 characters";
    if (description.trim().length > 500) e.description = "Keep it under 500 characters";
    if (demoClass.trim() && !DEMO_URL_RE.test(demoClass.trim())) e.demoClass = "Enter a full link starting with https://";
    for (const s of profile.subjects) {
      const n = Number(fees[s.variantId]);
      if (!Number.isFinite(n) || n < 1 || n > MAX_FEE) e[s.variantId] = `Fee must be between 1 and ${MAX_FEE}`;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (!validate()) {
      toast.error("Please check the highlighted fields");
      return;
    }
    try {
      setSaving(true);
      const payload: MyFacultyUpdatePayload = {
        qualifications: qualifications.split(",").map((q) => q.trim()).filter(Boolean),
        description: description.trim(),
        demoClass: demoClass.trim(),
        subjects: profile.subjects.map((s) => ({ variantId: s.variantId, price: Number(fees[s.variantId]) })),
      };
      if (imageFile) {
        const uploaded = await uploadToCloudinary({
          file: imageFile,
          uploadPreset: "faculties",
          cloudName: import.meta.env.VITE_CLOUDINARY_NAME,
        });
        payload.image = { url: uploaded.url, publicId: uploaded.publicId };
      }
      const message = await updateMyFacultyProfile(payload);
      toast.success(message || "Profile saved");
      await queryClient.invalidateQueries({ queryKey: ["my-faculty-profile"] });
      onDone();
    } catch (err) {
      handleApiError(err);
    } finally {
      setSaving(false);
    }
  };

  const feeError = profile.subjects.map((s) => errors[s.variantId]).find(Boolean);

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <FacultyImageField
        value={imagePreview}
        name={profile.name}
        error={imageError}
        onChange={(file, previewUrl) => {
          setImageFile(file);
          setImagePreview(previewUrl);
          setImageError("");
        }}
        onError={setImageError}
      />

      <label className="block space-y-1">
        <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Qualifications (comma separated)</span>
        <input className={inputCls(errors.qualifications)} value={qualifications} onChange={(e) => setQualifications(e.target.value)} />
        {errors.qualifications && <span className="text-xs text-red-600">{errors.qualifications}</span>}
      </label>

      <label className="block space-y-1">
        <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">About you</span>
        <textarea rows={4} className={inputCls(errors.description)} value={description} onChange={(e) => setDescription(e.target.value)} />
        {errors.description && <span className="text-xs text-red-600">{errors.description}</span>}
      </label>

      <label className="block space-y-1">
        <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Demo class link (optional)</span>
        <input className={inputCls(errors.demoClass)} placeholder="https://" value={demoClass} onChange={(e) => setDemoClass(e.target.value)} />
        {errors.demoClass && <span className="text-xs text-red-600">{errors.demoClass}</span>}
      </label>

      <div className="space-y-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Fees per subject (₹)</span>
        <p className="text-xs text-gray-400">
          Fee changes need admin approval. Your current fee stays live until the admin approves.
        </p>
        <ul className="space-y-2">
          {profile.subjects.map((s) => (
            <li key={s.variantId} className="flex items-center justify-between gap-3">
              <span className="text-sm text-[#2A1650] min-w-0">
                {s.subjectName} <span className="text-gray-400">· {s.className}</span>
              </span>
              <input
                type="number"
                min={1}
                max={MAX_FEE}
                className={`${inputCls(errors[s.variantId])} w-28`}
                value={fees[s.variantId] ?? ""}
                onChange={(e) => setFees((prev) => ({ ...prev, [s.variantId]: e.target.value }))}
                aria-label={`Fee for ${s.subjectName}`}
              />
            </li>
          ))}
        </ul>
        {feeError && <span className="text-xs text-red-600">{feeError}</span>}
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="px-4 py-2 rounded-xl border border-[#E4DDF2] text-sm font-semibold text-[#2A1650] disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded-xl bg-[#FF6B5E] text-sm font-semibold text-[#2A1650] disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
