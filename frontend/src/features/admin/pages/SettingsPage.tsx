import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import AdminPageContainer from "../../../shared/components/AdminPageContainer";
import { AdminPageActions } from "../components/AdminPageActions";
import { AdminButton, AdminField, adminInputCls } from "../components/ui";
import { getBusinessInfo, updateBusinessInfo } from "../../../api/settings.api";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import { BUSINESS_INFO_QUERY_KEY, phoneToTel, whatsappLink } from "../../../shared/utils/useBusinessInfo";
import type { BusinessInfo, BusinessInfoPayload } from "../../../shared/types/settings.types";

type Form = BusinessInfoPayload;
type Errors = Partial<Record<keyof Form, string>>;

const EMPTY: Form = { businessName: "", phone: "", whatsappNumber: "", email: "", address: "" };

const toForm = (info: BusinessInfo): Form => ({
  businessName: info.businessName,
  phone: info.phone,
  whatsappNumber: info.whatsappNumber,
  email: info.email,
  address: info.address ?? "",
});

const digits = (v: string) => v.replace(/\D/g, "");
const PHONE_CHARS = /^\+?[\d\s-]+$/;

/** Same rules as the server, so mistakes show before saving */
const validate = (f: Form): Errors => {
  const e: Errors = {};
  const name = f.businessName.trim();
  if (name.length < 2) e.businessName = "Enter the business name (at least 2 characters)";
  else if (name.length > 60) e.businessName = "Keep it to 60 characters or less";

  const phone = f.phone.trim();
  if (!phone) e.phone = "Enter a phone number";
  else if (!PHONE_CHARS.test(phone)) e.phone = "Use only digits, spaces, dashes and a leading +";
  else if (digits(phone).length < 10 || digits(phone).length > 15) e.phone = "Phone number must have 10 to 15 digits";

  const wa = f.whatsappNumber.trim();
  if (!wa) e.whatsappNumber = "Enter a WhatsApp number";
  else if (!PHONE_CHARS.test(wa)) e.whatsappNumber = "Use only digits, spaces, dashes and a leading +";
  else if (digits(wa).length < 11 || digits(wa).length > 15) e.whatsappNumber = "Add the country code, e.g. 91 98765 43210";

  const email = f.email.trim();
  if (!email) e.email = "Enter an email address";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Enter a valid email address";
  else if (email.length > 100) e.email = "Keep it to 100 characters or less";

  if (f.address.trim().length > 200) e.address = "Keep it to 200 characters or less";
  return e;
};

const sameForm = (a: Form, b: Form) =>
  (Object.keys(a) as (keyof Form)[]).every((k) => a[k].trim() === b[k].trim());

const SettingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery<BusinessInfo>({
    queryKey: BUSINESS_INFO_QUERY_KEY,
    queryFn: getBusinessInfo,
    staleTime: 0, // admin always sees the latest saved values
  });

  const [form, setForm] = useState<Form>(EMPTY);
  const [saved, setSaved] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  // fill the form once the saved values arrive (not again while editing)
  useEffect(() => {
    if (data && !saved) {
      setForm(toForm(data));
      setSaved(toForm(data));
    }
  }, [data, saved]);

  const dirty = !!saved && !sameForm(form, saved);

  // warn before closing the tab with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const setField = (key: keyof Form, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const copyPhoneToWhatsapp = () => setField("whatsappNumber", digits(form.phone).length === 10 ? `91${digits(form.phone)}` : digits(form.phone));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast.error("Please fix the highlighted fields");
      return;
    }
    try {
      setSaving(true);
      const result = await updateBusinessInfo({
        businessName: form.businessName.trim(),
        phone: form.phone.trim(),
        whatsappNumber: form.whatsappNumber.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
      });
      queryClient.setQueryData(BUSINESS_INFO_QUERY_KEY, result); // the site uses the new values straight away
      setForm(toForm(result));
      setSaved(toForm(result));
      toast.success("Business details saved");
    } catch (err) {
      const serverErrors = handleApiError(err);
      if (serverErrors) setErrors(serverErrors as Errors);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (saved) setForm(saved);
    setErrors({});
  };

  /* ── loading / error ── */
  if (isLoading || (!saved && !isError)) {
    return (
      <AdminPageContainer>
        <AdminPageActions title="Settings" />
        <div className="rounded-2xl border border-[#E4DDF2] bg-white p-5 sm:p-6 animate-pulse space-y-4 max-w-3xl">
          <div className="h-5 w-40 rounded bg-[#F4F1FA]" />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-11 rounded-xl bg-[#F4F1FA]" />
          ))}
        </div>
      </AdminPageContainer>
    );
  }

  if (isError || !saved) {
    return (
      <AdminPageContainer>
        <AdminPageActions title="Settings" />
        <div className="rounded-2xl border border-[#E4DDF2] bg-white p-6 text-center max-w-3xl">
          <p className="m-0 text-sm text-gray-600">Couldn't load the business details.</p>
          <AdminButton variant="soft" size="sm" className="mt-3" onClick={() => refetch()}>
            Try again
          </AdminButton>
        </div>
      </AdminPageContainer>
    );
  }

  const previewTel = phoneToTel(form.phone);

  return (
    <AdminPageContainer>
      <AdminPageActions title="Settings" />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] items-start">
        {/* ── Form ── */}
        <form onSubmit={handleSave} noValidate className="rounded-2xl border border-[#E4DDF2] bg-white">
          <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-[#EFE9FA]">
            <h2 className="m-0 text-base font-bold text-[#2A1650]">Business info</h2>
            <p className="m-0 mt-1 text-sm text-gray-500">
              Shown on the website: footer, contact buttons, WhatsApp button and the Privacy &amp; Terms pages.
            </p>
          </div>

          <div className="px-5 sm:px-6 py-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <AdminField label="Business name" required error={errors.businessName} htmlFor="s-name">
                <input
                  id="s-name"
                  value={form.businessName}
                  onChange={(e) => setField("businessName", e.target.value)}
                  maxLength={60}
                  placeholder="e.g. Mentor Live"
                  className={adminInputCls(errors.businessName)}
                />
              </AdminField>
            </div>

            <AdminField label="Phone" required hint="(as shown on the site)" error={errors.phone} htmlFor="s-phone">
              <input
                id="s-phone"
                type="tel"
                inputMode="tel"
                autoComplete="off"
                value={form.phone}
                onChange={(e) => setField("phone", e.target.value)}
                placeholder="+91 98765 43210"
                className={adminInputCls(errors.phone)}
              />
            </AdminField>

            <AdminField label="WhatsApp number" required hint="(with country code)" error={errors.whatsappNumber} htmlFor="s-wa">
              {/* "Same as phone" sits inside the box, so both columns' errors line up */}
              <div className="relative">
                <input
                  id="s-wa"
                  type="tel"
                  inputMode="tel"
                  autoComplete="off"
                  value={form.whatsappNumber}
                  onChange={(e) => setField("whatsappNumber", e.target.value)}
                  placeholder="91 98765 43210"
                  className={`${adminInputCls(errors.whatsappNumber)} pr-[118px]`}
                />
                <button
                  type="button"
                  onClick={copyPhoneToWhatsapp}
                  disabled={digits(form.phone).length < 10}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 px-3 rounded-full text-xs font-semibold bg-[#F4F1FA] text-[#6D35D9] hover:bg-[#EDE6FB] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  Same as phone
                </button>
              </div>
            </AdminField>

            <div className="sm:col-span-2">
              <AdminField label="Email" required error={errors.email} htmlFor="s-email">
                <input
                  id="s-email"
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  value={form.email}
                  onChange={(e) => setField("email", e.target.value)}
                  maxLength={100}
                  placeholder="info@example.com"
                  className={adminInputCls(errors.email)}
                />
              </AdminField>
            </div>

            <div className="sm:col-span-2">
              <AdminField label="Address" hint="(optional, shown in the footer)" error={errors.address} htmlFor="s-address">
                <textarea
                  id="s-address"
                  rows={3}
                  value={form.address}
                  onChange={(e) => setField("address", e.target.value)}
                  maxLength={200}
                  placeholder="e.g. Kozhikode, Kerala"
                  className={`${adminInputCls(errors.address)} resize-y min-h-[84px]`}
                />
                <p className="m-0 mt-1 text-right text-[11px] text-gray-400 tabular-nums">{form.address.length}/200</p>
              </AdminField>
            </div>
          </div>

          <div className="px-5 sm:px-6 py-4 border-t border-[#EFE9FA] flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="m-0 text-xs text-gray-500" aria-live="polite">
              {dirty ? <span className="text-amber-600 font-medium">You have unsaved changes</span> : "All changes saved"}
            </p>
            <div className="flex gap-2">
              <AdminButton variant="outline" onClick={handleReset} disabled={!dirty || saving} className="flex-1 sm:flex-none">
                Discard
              </AdminButton>
              <AdminButton type="submit" loading={saving} disabled={!dirty} className="flex-1 sm:flex-none">
                Save changes
              </AdminButton>
            </div>
          </div>
        </form>

        {/* ── Preview ── */}
        <aside className="rounded-2xl border border-[#E4DDF2] bg-white p-5 lg:sticky lg:top-24">
          <h2 className="m-0 text-sm font-bold text-[#2A1650]">Preview</h2>
          <p className="m-0 mt-0.5 text-xs text-gray-500">How the footer contact will look</p>
          <div className="mt-4 rounded-xl bg-[#24133F] p-4 text-sm flex flex-col gap-2 min-w-0">
            <span className="text-[10px] font-extrabold tracking-[0.16em] text-[#FFB59E]">CONTACT</span>
            <span className="font-extrabold text-base text-white break-words">{form.phone || "—"}</span>
            <span className="inline-flex items-center gap-2 font-semibold text-[#CFE3FF]">
              <span className="w-2 h-2 rounded-full bg-[#25D366]" aria-hidden />
              Chat on WhatsApp
            </span>
            <span className="font-semibold text-[#CFE3FF] break-all">{form.email || "—"}</span>
            {form.address.trim() && <span className="text-[#D9D0EE] whitespace-pre-line break-words">{form.address.trim()}</span>}
            <span className="mt-2 pt-2 border-t border-white/10 text-[11px] text-[#A99DC4] break-words">
              © {new Date().getFullYear()} {form.businessName.trim() || "—"}. All rights reserved.
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={`tel:${previewTel}`}
              className="text-xs font-semibold text-[#6D35D9] hover:underline"
            >
              Test call link
            </a>
            <span className="text-gray-300" aria-hidden>·</span>
            <a
              href={whatsappLink(form.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-[#6D35D9] hover:underline"
            >
              Test WhatsApp link
            </a>
          </div>
        </aside>
      </div>
    </AdminPageContainer>
  );
};

export default SettingsPage;
