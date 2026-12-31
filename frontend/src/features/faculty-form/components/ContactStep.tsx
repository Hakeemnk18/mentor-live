import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { adminInputCls } from "../../admin/components/ui";
import { sendFacultyApplicationCode, verifyFacultyApplicationCode } from "../../../api/faculty.api";
import { EMAIL_RE, type FacultyForm } from "../hooks/useFacultyForm";
import { FormField, FormSection } from "./FormParts";

/** The server's code lasts 5 minutes. Keep this equal to the backend value. */
const CODE_VALID_MS = 5 * 60 * 1000;
/** Wait before a new code can be asked for (stops double taps). */
const RESEND_WAIT_MS = 30 * 1000;
/** Used when the server does not say how long to wait. Matches the verify limit window. */
const DEFAULT_BLOCK_MS = 15 * 60 * 1000;

/** Indian mobile: 10 digits, starting with 6, 7, 8 or 9. */
const INDIAN_MOBILE = /^[6-9]\d{9}$/;

const formatCountdown = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

/** Masks the number for display: +91 •••••• 3540 */
const maskPhone = (digits: string) => `+91 •••••• ${digits.slice(-4)}`;

type ApiErr = {
  response?: { status?: number; data?: { message?: string }; headers?: Record<string, string> };
};

const errorMessage = (err: unknown): string => (err as ApiErr)?.response?.data?.message ?? "";

/** If the server refused with "too many requests", returns when the block ends. Otherwise null. */
const blockedUntilFrom = (err: unknown): number | null => {
  const response = (err as ApiErr)?.response;
  if (response?.status !== 429) return null;
  const resetSeconds = Number(response.headers?.["ratelimit-reset"]);
  return Date.now() + (resetSeconds > 0 ? resetSeconds * 1000 : DEFAULT_BLOCK_MS);
};

/** Ticks once a second while `active` is true, so countdowns stay current. */
function useTick(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [active]);
  return now;
}

/**
 * Public sign-up, first step: email, then a WhatsApp OTP to the mobile number.
 * The OTP lasts 5 minutes and is shown with a countdown. If the server limits requests
 * (too many OTPs or checks), the buttons stay disabled until the limit ends.
 */
export default function ContactStep({ form }: { form: FacultyForm }) {
  const { errors, clearFieldError } = form;

  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [resendAt, setResendAt] = useState<number | null>(null);
  /** The server limits asking for codes and checking codes separately, each with its own end time. */
  const [sendBlockedUntil, setSendBlockedUntil] = useState<number | null>(null);
  const [checkBlockedUntil, setCheckBlockedUntil] = useState<number | null>(null);
  const [otp, setOtp] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  /** Set when this phone had a rejected request: the reason the admin gave. */
  const [previousReason, setPreviousReason] = useState<string | null>(null);

  const emailTrimmed = form.contactEmail.trim();
  const emailValid = EMAIL_RE.test(emailTrimmed);
  /** The email error shows once the user leaves the field, not while they are still typing. */
  const [emailTouched, setEmailTouched] = useState(false);
  const emailError = errors.contactEmail
    ?? (emailTouched && !emailValid ? (emailTrimmed ? "Enter a valid email address" : "Email is required") : undefined);

  const digits = form.contactPhone.replace(/^\+91/, "");
  const phoneTyped = digits.length > 0;
  const phoneValid = INDIAN_MOBILE.test(digits);
  const codeSent = expiresAt !== null;

  const now = useTick(!form.phoneVerified);
  const codeRemaining = expiresAt !== null ? expiresAt - now : 0;
  const codeExpired = codeSent && codeRemaining <= 0;
  const resendRemaining = resendAt !== null ? resendAt - now : 0;
  const checkBlockRemaining = checkBlockedUntil !== null ? checkBlockedUntil - now : 0;
  const checkBlocked = checkBlockRemaining > 0;
  // a new code is no use while codes cannot be checked, so that limit stops sending too
  const sendBlockRemaining = Math.max(sendBlockedUntil !== null ? sendBlockedUntil - now : 0, checkBlockRemaining);
  const sendBlocked = sendBlockRemaining > 0;
  const canResend = !sending && !sendBlocked && resendRemaining <= 0;

  const phoneHint = !phoneTyped
    ? form.options.verifyPhone
      ? "Enter the 10-digit mobile number registered on WhatsApp. The OTP is sent to it."
      : "Enter the 10-digit WhatsApp mobile number"
    : digits.length < 10
      ? `Enter all 10 digits (${10 - digits.length} more)`
      : !phoneValid
        ? "Indian mobile numbers begin with 6, 7, 8 or 9"
        : null;

  const resetCode = () => {
    setExpiresAt(null);
    setResendAt(null);
    setOtp("");
    setCodeError(null);
    // the limits belong to the old number
    setSendBlockedUntil(null);
    setCheckBlockedUntil(null);
  };

  const sendCode = async () => {
    // the OTP is for this tutor's contact details, so the email must be right before anything is sent
    if (!emailValid) {
      setEmailTouched(true);
      return;
    }
    if (!phoneValid || sendBlocked) return;
    try {
      setSending(true);
      setCodeError(null);
      // every send is a new code: a saved draft only opens after the tutor types it, never from an earlier check
      await sendFacultyApplicationCode(form.contactPhone, emailTrimmed);
      setOtp("");
      setExpiresAt(Date.now() + CODE_VALID_MS);
      setResendAt(Date.now() + RESEND_WAIT_MS);
      toast.success("OTP sent via WhatsApp");
    } catch (err) {
      const until = blockedUntilFrom(err);
      if (until) {
        setSendBlockedUntil(until);
      } else if ((err as ApiErr)?.response?.status === 409) {
        // the email is taken: show it under the email field, where the tutor can fix it
        form.setErrors((prev) => ({
          ...prev,
          contactEmail: errorMessage(err) || "This email already has another account. Use a different contact email.",
        }));
      } else {
        setCodeError(errorMessage(err) || "We could not send the OTP. Please try again shortly.");
      }
    } finally {
      setSending(false);
    }
  };

  /** After the OTP: saved answers for this number are filled in, then the form opens. Never throws. */
  const openSaved = async () => {
    const message = await form.afterPhoneVerified();
    if (message) toast.success(message);
  };

  const retryOpenSaved = async () => {
    setVerifying(true);
    await openSaved();
    setVerifying(false);
  };

  const verifyCode = async () => {
    if (checkBlocked) return;
    if (codeExpired) {
      setCodeError("The OTP has expired. Request a new OTP to continue.");
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setCodeError("Enter the 6-digit OTP sent via WhatsApp.");
      return;
    }
    try {
      setVerifying(true);
      setCodeError(null);
      const res = await verifyFacultyApplicationCode(form.contactPhone, otp, emailTrimmed);
      if (res?.previousRequest) {
        setPreviousReason(res.previousRequest.rejectionReason || "No reason was given.");
      }
      clearFieldError("contactVerify");
      toast.success("Mobile number verified");
      await openSaved();
    } catch (err) {
      const until = blockedUntilFrom(err);
      if (until) {
        setCheckBlockedUntil(until);
        return;
      }
      const message = errorMessage(err).toLowerCase();
      if (message.includes("expired")) {
        setCodeError("The OTP has expired. Request a new OTP to continue.");
        setExpiresAt(Date.now() - 1);
      } else if (message.includes("maximum")) {
        setCodeError("Too many incorrect attempts. Request a new OTP to continue.");
      } else {
        setCodeError("Invalid OTP. Check the code in your WhatsApp message and try again.");
      }
    } finally {
      setVerifying(false);
    }
  };

  return (
    <FormSection>
      <FormField label="Email" required hint="We write to this address when the request is accepted" error={emailError}>
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          value={form.contactEmail}
          onChange={(e) => { form.setContactEmail(e.target.value); clearFieldError("contactEmail"); }}
          onBlur={() => setEmailTouched(true)}
          disabled={form.emailLocked}
          maxLength={100}
          placeholder="you@example.com"
          aria-invalid={!!emailError}
          className={adminInputCls(!!emailError)}
        />
      </FormField>

      <FormField
        label="WhatsApp mobile number"
        required
        hint={form.phoneVerified ? undefined : phoneHint ?? undefined}
        error={errors.contactPhone ?? (phoneTyped && !phoneValid && digits.length === 10 ? "Enter a valid Indian mobile number" : undefined)}
      >
        <div className="flex items-center gap-2">
          <span className="h-11 px-3 inline-flex items-center rounded-lg bg-[#F4F1FA] text-sm font-semibold text-[#2A1650]">+91</span>
          <input
            inputMode="numeric"
            autoComplete="tel-national"
            value={digits}
            /* locked once the OTP is sent; "Change number" unlocks it */
            disabled={form.phoneVerified || codeSent}
            onChange={(e) => {
              const next = e.target.value.replace(/\D/g, "").slice(0, 10);
              form.setContactPhone(next ? `+91${next}` : "");
              resetCode();
            }}
            placeholder="98765 43210"
            aria-label="WhatsApp mobile number, 10 digits"
            className={`${adminInputCls(!!errors.contactPhone)} tracking-wider tabular-nums disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed`}
          />
        </div>
      </FormField>

      {previousReason !== null && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          <p className="m-0 font-semibold">Previous application was not approved</p>
          <p className="m-0 mt-1">Reason: {previousReason}</p>
          <p className="m-0 mt-1">Your earlier answers are kept. Correct them in the next steps and send the request again.</p>
        </div>
      )}

      {sendBlocked && !form.phoneVerified && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
          <p className="m-0 font-semibold">Too many attempts for this number</p>
          <p className="m-0 mt-1">
            {checkBlocked ? "You can enter an OTP again in" : "You can request a new OTP in"}{" "}
            <span className="font-bold tabular-nums">
              {formatCountdown(checkBlocked ? checkBlockRemaining : sendBlockRemaining)}
            </span>
            .{!checkBlocked && codeSent && !codeExpired && " You can still enter the OTP you already have."}
          </p>
        </div>
      )}

      {/* Admin enters the number directly; only the public sign-up checks it with an OTP */}
      {!form.options.verifyPhone ? null : form.phoneVerified ? (
        <div className="flex items-center gap-2 rounded-lg bg-green-50 border border-green-200 px-3 py-2.5 text-sm font-semibold text-green-700">
          <span aria-hidden="true" className="grid place-items-center h-6 w-6 rounded-full bg-green-600 text-white text-xs">✓</span>
          Mobile number verified
        </div>
      ) : form.savedLoadFailed ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
          <p className="m-0">Your number is verified, but we could not load your saved application. Please try again.</p>
          <button
            type="button"
            onClick={retryOpenSaved}
            disabled={verifying}
            className="cursor-pointer h-10 px-5 rounded-full text-sm font-bold text-white bg-[#FF6B5E] hover:bg-[#f25a4d] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {verifying ? "Loading…" : "Try again"}
          </button>
        </div>
      ) : !codeSent ? (
        <div className="flex flex-col gap-2 sm:items-end">
          <button
            type="button"
            onClick={sendCode}
            disabled={!phoneValid || sending || sendBlocked}
            className="cursor-pointer w-full sm:w-auto h-12 px-6 rounded-full text-[15px] font-bold text-white bg-[#FF6B5E] hover:bg-[#f25a4d] shadow-[0_10px_24px_-12px_rgba(255,107,94,.9)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
          >
            {sending ? "Sending OTP…" : "Send OTP via WhatsApp"}
          </button>
          {codeError && !sendBlocked && <p role="alert" className="m-0 w-full text-sm text-red-600">{codeError}</p>}
        </div>
      ) : (
        <div className={`rounded-xl border p-4 space-y-3 ${codeExpired ? "border-amber-300 bg-amber-50" : "border-[#E4DDF2] bg-[#FAF8FE]"}`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="m-0 font-semibold text-[#2A1650]">Verify your mobile number</p>
              <p className="m-0 text-sm text-gray-600">
                6-digit OTP sent via WhatsApp to {maskPhone(digits)}.{" "}
                <button type="button" onClick={() => { form.setContactPhone(""); resetCode(); }} className="cursor-pointer underline text-[#6D35D9] font-semibold">
                  Change number
                </button>
              </p>
            </div>
            {codeExpired ? (
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-200 text-amber-900">OTP expired</span>
            ) : (
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white border border-[#E4DDF2] text-[#2A1650] tabular-nums">
                Valid for {formatCountdown(codeRemaining)}
              </span>
            )}
          </div>

          {codeExpired && (
            <p className="m-0 text-sm font-semibold text-amber-900">
              The OTP has expired. Request a new OTP to continue.
            </p>
          )}

          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            value={otp}
            disabled={codeExpired || verifying || checkBlocked}
            onChange={(e) => { setOtp(e.target.value.replace(/\D/g, "").slice(0, 6)); setCodeError(null); clearFieldError("contactVerify"); }}
            placeholder="······"
            aria-label="6-digit OTP from WhatsApp"
            className={`w-full h-14 rounded-xl border bg-white text-center text-2xl font-bold tracking-[0.5em] text-[#2A1650] tabular-nums placeholder:text-gray-300 focus:outline-none focus:border-[#6D35D9] disabled:bg-gray-100 ${
              codeError || errors.contactVerify ? "border-red-400" : "border-[#E4DDF2]"
            }`}
          />

          {!checkBlocked && (codeError || errors.contactVerify) && (
            <p role="alert" className="m-0 text-sm text-red-600">{codeError ?? errors.contactVerify}</p>
          )}

          {/* Primary action (Verify) on the right; on phones it stacks with Verify on top */}
          <div className="flex flex-col sm:flex-row-reverse gap-2">
            <button
              type="button"
              onClick={verifyCode}
              disabled={verifying || codeExpired || checkBlocked || otp.length !== 6}
              className="cursor-pointer h-12 px-6 rounded-full text-[15px] font-bold text-white bg-[#FF6B5E] hover:bg-[#f25a4d] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {verifying ? "Verifying…" : "Verify"}
            </button>
            <button
              type="button"
              onClick={sendCode}
              disabled={!canResend}
              className={`cursor-pointer h-12 px-5 rounded-full text-sm font-bold border transition-colors disabled:cursor-not-allowed ${
                codeExpired
                  ? "border-[#FF6B5E] text-[#c2453b] bg-white hover:bg-[#FFF1EF]"
                  : "border-[#E4DDF2] text-[#6D35D9] bg-white hover:bg-[#F4F1FA] disabled:opacity-50"
              }`}
            >
              {sending
                ? "Sending OTP…"
                : sendBlocked
                  ? `Available in ${formatCountdown(sendBlockRemaining)}`
                  : resendRemaining > 0
                    ? `Resend OTP in ${Math.ceil(resendRemaining / 1000)}s`
                    : "Resend OTP"}
            </button>
          </div>
        </div>
      )}
    </FormSection>
  );
}
