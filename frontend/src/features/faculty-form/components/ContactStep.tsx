import { useState } from "react";
import toast from "react-hot-toast";
import { adminInputCls } from "../../admin/components/ui";
import { sendFacultyApplicationCode, verifyFacultyApplicationCode } from "../../../api/faculty.api";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import type { FacultyForm } from "../hooks/useFacultyForm";
import { FormField, FormSection } from "./FormParts";

/**
 * Public sign-up only: email, and a mobile number confirmed with a 6-digit code.
 * The code uses the same send / verify routes the booking OTP uses.
 */
export default function ContactStep({ form }: { form: FacultyForm }) {
  const { errors, clearFieldError } = form;
  const [codeSent, setCodeSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const digits = form.contactPhone.replace(/^\+91/, "");
  const phoneReady = /^\d{10}$/.test(digits);

  const sendCode = async () => {
    try {
      setSending(true);
      const { alreadyVerified } = await sendFacultyApplicationCode(form.contactPhone);
      if (alreadyVerified) {
        form.setPhoneVerified(true);
        toast.success("This number is already confirmed");
        return;
      }
      setCodeSent(true);
      toast.success("Code sent on WhatsApp / SMS");
    } catch (err) {
      handleApiError(err);
    } finally {
      setSending(false);
    }
  };

  const verifyCode = async () => {
    if (!/^\d{6}$/.test(otp)) {
      form.setErrors((prev) => ({ ...prev, contactVerify: "Enter the 6-digit code" }));
      return;
    }
    try {
      setVerifying(true);
      await verifyFacultyApplicationCode(form.contactPhone, otp);
      form.setPhoneVerified(true);
      clearFieldError("contactVerify");
      toast.success("Phone confirmed");
    } catch (err) {
      handleApiError(err);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <FormSection>
      <FormField label="Email" required hint="We write to this address when the request is accepted" error={errors.contactEmail}>
        <input
          type="email"
          value={form.contactEmail}
          onChange={(e) => { form.setContactEmail(e.target.value); clearFieldError("contactEmail"); }}
          maxLength={100}
          placeholder="you@example.com"
          className={adminInputCls(!!errors.contactEmail)}
        />
      </FormField>

      <FormField label="Mobile number" required error={errors.contactPhone}>
        <div className="flex items-center gap-2">
          <span className="h-10 px-3 inline-flex items-center rounded-lg bg-[#F4F1FA] text-sm font-semibold text-[#2A1650]">+91</span>
          <input
            inputMode="numeric"
            value={digits}
            onChange={(e) => {
              const next = e.target.value.replace(/\D/g, "").slice(0, 10);
              form.setContactPhone(next ? `+91${next}` : "");
              setCodeSent(false);
              setOtp("");
            }}
            placeholder="10-digit number"
            className={adminInputCls(!!errors.contactPhone)}
          />
        </div>
      </FormField>

      {form.phoneVerified ? (
        <p className="m-0 rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-sm font-semibold text-green-700">
          ✓ Phone confirmed
        </p>
      ) : (
        <div className="rounded-xl border border-[#E4DDF2] bg-[#FAF8FE] p-3 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={sendCode}
              disabled={!phoneReady || sending}
              className="h-9 px-4 rounded-full text-sm font-semibold text-[#6D35D9] bg-white border border-[#E4DDF2] hover:bg-[#F4F1FA] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sending ? "Sending…" : codeSent ? "Send again" : "Send code"}
            </button>
            {!phoneReady && <span className="text-xs text-gray-500">Enter the number first</span>}
          </div>

          {codeSent && (
            <div className="flex flex-wrap items-start gap-2">
              <input
                inputMode="numeric"
                value={otp}
                onChange={(e) => { setOtp(e.target.value.replace(/\D/g, "").slice(0, 6)); clearFieldError("contactVerify"); }}
                placeholder="6-digit code"
                aria-label="6-digit code"
                className={`w-40 h-10 px-3 rounded-lg border bg-white text-[#2A1650] tracking-widest tabular-nums focus:outline-none focus:border-[#6D35D9] ${
                  errors.contactVerify ? "border-red-400" : "border-[#E4DDF2]"
                }`}
              />
              <button
                type="button"
                onClick={verifyCode}
                disabled={verifying || otp.length !== 6}
                className="h-10 px-4 rounded-full text-sm font-semibold text-white bg-[#6D35D9] hover:bg-[#5B2BC0] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {verifying ? "Checking…" : "Confirm"}
              </button>
            </div>
          )}
          {errors.contactVerify && <p className="m-0 text-xs text-red-500">{errors.contactVerify}</p>}
        </div>
      )}
    </FormSection>
  );
}
