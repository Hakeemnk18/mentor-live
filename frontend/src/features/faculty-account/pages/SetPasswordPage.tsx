import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { setFacultyPassword } from "../../../api/faculty.api";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import PasswordInput from "../../../shared/components/PasswordInput";

/** Opened from the approval email. Sets the first password; the link works once. */
export default function SetPasswordPage() {
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const validate = (): string => {
    if (password.length < 8) return "Use at least 8 characters";
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "Use at least one letter and one number";
    if (password !== confirm) return "The two passwords do not match";
    return "";
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validate();
    setError(problem);
    if (problem) return;
    try {
      setBusy(true);
      await setFacultyPassword(token, password);
      toast.success("Password saved. Log in to continue.");
      navigate("/faculty-login", { replace: true });
    } catch (err) {
      handleApiError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#FAF8FE] flex items-center justify-center px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-sm bg-white rounded-2xl border border-[#EFE9FA] shadow-sm p-6 space-y-4">
        <div>
          <h1 className="text-xl font-bold text-[#2A1650]">Set your password</h1>
          <p className="text-sm text-gray-500 mt-1">At least 8 characters, with a letter and a number.</p>
        </div>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-gray-700">New password</span>
          <PasswordInput
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            inputClassName="w-full h-10 px-3 rounded-lg border border-[#E4DDF2] text-[#2A1650] focus:outline-none focus:border-[#6D35D9]"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-gray-700">Confirm password</span>
          <PasswordInput
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            inputClassName="w-full h-10 px-3 rounded-lg border border-[#E4DDF2] text-[#2A1650] focus:outline-none focus:border-[#6D35D9]"
          />
        </label>
        {error && <p className="text-xs text-red-500">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full h-10 rounded-full text-sm font-semibold text-white bg-[#6D35D9] hover:bg-[#5B2BC0] disabled:opacity-50"
        >
          {busy ? "Saving…" : "Save password"}
        </button>
      </form>
    </div>
  );
}
