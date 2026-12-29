import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { loginFaculty, requestFacultyPasswordLink } from "../../../api/faculty.api";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import PasswordInput from "../../../shared/components/PasswordInput";

/** Tutor log in. Only approved tutors with a password get in. */
export default function FacultyLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const location = useLocation();
  /* "email me a link" instead of the password form */
  const [linkMode, setLinkMode] = useState(!!(location.state as { forgot?: boolean } | null)?.forgot);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setBusy(true);
      if (linkMode) {
        await requestFacultyPasswordLink(email.trim());
        toast.success("Email sent");
        return;
      }
      await loginFaculty(email.trim(), password);
      navigate("/manage-profile", { replace: true });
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
          <h1 className="text-xl font-bold text-[#2A1650]">{linkMode ? "Get a password link" : "Tutor log in"}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {linkMode ? "Enter the email you signed up with. We will send a link to set your password." : "Use the email and password you set after approval."}
          </p>
        </div>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-gray-700">Email</span>
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-[#E4DDF2] text-[#2A1650] focus:outline-none focus:border-[#6D35D9]"
          />
        </label>
        {!linkMode && (
        <label className="block space-y-1">
          <span className="text-sm font-medium text-gray-700">Password</span>
          <PasswordInput
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            inputClassName="w-full h-10 px-3 rounded-lg border border-[#E4DDF2] text-[#2A1650] focus:outline-none focus:border-[#6D35D9]"
          />
        </label>
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full h-10 rounded-full text-sm font-semibold text-white bg-[#6D35D9] hover:bg-[#5B2BC0] disabled:opacity-50"
        >
          {linkMode ? (busy ? "Sending…" : "Email me a link") : busy ? "Logging in…" : "Log in"}
        </button>
        <button
          type="button"
          onClick={() => setLinkMode((m) => !m)}
          className="w-full text-sm font-semibold text-[#6D35D9] hover:underline cursor-pointer"
        >
          {linkMode ? "Back to log in" : "First time or forgot password?"}
        </button>
        <p className="m-0 text-center text-xs text-gray-500">
          Not a tutor with us yet? <Link to="/join-as-faculty" className="font-semibold text-[#6D35D9]">Apply here</Link>
        </p>
      </form>
    </div>
  );
}
