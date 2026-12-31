import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { CountryCode } from "libphonenumber-js";
import { getFacultyPublicProfile } from "../../../api/faculty.api";
import { createLead } from "../../../api/lead.api";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import { useBusinessInfo } from "../../../shared/utils/useBusinessInfo";
import { usePageTitle } from "../../../shared/utils/usePageTitle";
import { useScrollToTopOnChange } from "../../../shared/hooks/useScrollToTopOnChange";
import {
  EMPTY_DEMO_DETAILS,
  readPhone,
  toInternationalPhone,
  type DemoDetails,
  type DemoErrors,
} from "../components/demo/demoDetails";
import BearFormShell from "../components/ui/BearFormShell";
import { errorTextCls, fieldCls } from "../components/ui/formStyles";
import { Check, Spinner } from "../components/ui/Icons";
import PhoneNumberInput from "../components/ui/PhoneNumberInput";
import SelectField from "../components/ui/SelectField";
import { useDemoOptions } from "../hooks/useDemoOptions";

const PURPOSE_MAX = 200; // same limit as the API
const fieldLabel = "text-sm font-bold text-ml-ink";
const mainButton =
  "h-[54px] w-full rounded-2xl bg-ml-coral text-ml-deep font-extrabold text-base inline-flex items-center justify-center gap-2.5 cursor-pointer transition hover:brightness-105 disabled:opacity-60 disabled:cursor-not-allowed";

/**
 * Ask for a demo class: name, class, syllabus and WhatsApp number.
 * Links can fill in the choices, e.g. /book-demo?facultyId=…&variantId=… from a tutor's profile.
 */
const BookDemoPage: React.FC = () => {
  usePageTitle("Book a Demo Class");
  const business = useBusinessInfo();
  const [params] = useSearchParams();
  const facultyId = params.get("facultyId") ?? "";

  const [chosen, setChosen] = useState({
    syllabusId: params.get("syllabusId") ?? "",
    classId: params.get("classId") ?? "",
    variantId: params.get("variantId") ?? "",
  });
  const [details, setDetails] = useState<DemoDetails>(EMPTY_DEMO_DETAILS);
  const [errors, setErrors] = useState<DemoErrors>({});

  /* ── Tutor, when the demo is with one of them. If the profile can't load, the general form is shown. ── */
  const { data: tutor, isLoading: tutorLoading } = useQuery({
    queryKey: ["faculty-public-profile", facultyId, "", ""],
    queryFn: () => getFacultyPublicProfile(facultyId),
    enabled: !!facultyId,
    retry: 1, // an old or wrong tutor link should fall back quickly
    refetchOnWindowFocus: false,
  });
  const offerings = tutor?.subjectOffering.length ? tutor.subjectOffering : undefined;
  const { classes, syllabuses, studentClass, syllabus, subject, loading, failed, retry } = useDemoOptions(
    chosen,
    offerings,
    !tutorLoading,
  );

  const demoMutation = useMutation({
    mutationFn: createLead,
    onError: (err) => setErrors((handleApiError(err) as DemoErrors | null) ?? {}),
  });
  const topRef = useRef<HTMLDivElement>(null);
  useScrollToTopOnChange(topRef, demoMutation.isSuccess ? "sent" : "form");

  const clearError = (field: keyof DemoErrors) => setErrors((prev) => ({ ...prev, [field]: undefined }));
  const changeDetails = (field: "name" | "phone", patch: Partial<DemoDetails>) => {
    setDetails((prev) => ({ ...prev, ...patch }));
    clearError(field);
  };
  const choose = (field: "classId" | "syllabusId", id: string) => {
    // keeps what is on the screen, also when it was chosen by the link
    setChosen((prev) => ({ ...prev, classId: studentClass?.id ?? "", syllabusId: syllabus?.id ?? "", [field]: id }));
    clearError(field);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (demoMutation.isPending) return;
    const phone = toInternationalPhone(details);
    if (details.name.trim().length < 2 || !studentClass || !syllabus || !phone) {
      setErrors({
        name: details.name.trim().length < 2 ? "Enter your name" : undefined,
        classId: studentClass ? undefined : "Choose your class",
        syllabusId: syllabus ? undefined : "Choose your syllabus",
        phone: phone ? undefined : "Enter a valid WhatsApp number",
      });
      return;
    }
    setErrors({});
    demoMutation.mutate({
      type: "demo",
      purpose: `Demo class${subject ? `: ${subject.name}` : ""}${tutor ? ` with ${tutor.name}` : ""}`.slice(0, PURPOSE_MAX),
      name: details.name.trim(),
      phone,
      syllabusId: syllabus.id,
      syllabusName: syllabus.name,
      classId: studentClass.id,
      className: studentClass.name,
      subjectName: subject?.name ?? null,
      facultyId: tutor?.id ?? null,
      facultyName: tutor?.name ?? null,
    });
  };

  return (
    <div ref={topRef} className="scroll-mt-[72px]">
      <BearFormShell
        tag={demoMutation.isSuccess ? "REQUEST SENT" : "DEMO CLASS"}
        says={demoMutation.isSuccess ? "Yay! See you in class." : "Hi! Come and try a class with us."}
        pose={demoMutation.isSuccess ? "celebrate" : "guide"}
      >
        {demoMutation.isSuccess ? (
          <div className="my-auto flex flex-col items-center text-center gap-4 py-3" role="status">
            <span className="w-14 h-14 rounded-full bg-[#DDF3E6] text-[#1E7A4B] flex items-center justify-center">
              <Check className="w-7 h-7" />
            </span>
            <h1 className="m-0 font-display font-extrabold text-[28px] leading-tight tracking-[-0.03em] text-ml-deep">Request sent</h1>
            <p className="m-0 text-base leading-relaxed text-ml-muted break-words">
              We'll message you on WhatsApp at <strong className="text-ml-ink whitespace-nowrap">{toInternationalPhone(details)}</strong> to
              arrange your demo class{tutor ? ` with ${tutor.name}` : ""}.
            </p>
            <Link to="/book-tutor" className={`${mainButton} mt-2`}>
              Browse tutors
            </Link>
            <a
              href={business.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-11 inline-flex items-center text-sm font-bold text-ml-deep underline underline-offset-4"
            >
              Chat with us on WhatsApp
            </a>
          </div>
        ) : (
          <form noValidate onSubmit={submit} className="my-auto flex flex-col gap-5">
            <div>
              <h1 className="m-0 font-display font-extrabold text-[clamp(26px,6vw,32px)] leading-tight tracking-[-0.03em] text-ml-deep">
                Book a demo class
              </h1>
              <p className="m-0 mt-1.5 text-[15px] leading-relaxed text-ml-muted break-words">
                {tutor ? (
                  <>
                    With <strong className="text-ml-ink">{tutor.name}</strong>
                    {subject && ` · ${subject.name}`}
                  </>
                ) : (
                  "We'll message you on WhatsApp to fix a time."
                )}
              </p>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className={fieldLabel}>Name</span>
              <input
                value={details.name}
                onChange={(e) => changeDetails("name", { name: e.target.value })}
                placeholder="Student's name"
                autoComplete="name"
                maxLength={100}
                aria-invalid={!!errors.name}
                className={fieldCls(errors.name)}
              />
              {errors.name && <span className={errorTextCls}>{errors.name}</span>}
            </label>

            <div className="grid grid-cols-1 min-[500px]:grid-cols-2 gap-x-3 gap-y-5">
              <SelectField
                label="Class"
                placeholder="Select class"
                options={classes}
                value={studentClass?.id ?? ""}
                onChange={(id) => choose("classId", id)}
                loading={loading}
                error={errors.classId}
              />
              <SelectField
                label="Syllabus"
                placeholder="Select syllabus"
                options={syllabuses}
                value={syllabus?.id ?? ""}
                onChange={(id) => choose("syllabusId", id)}
                loading={loading}
                error={errors.syllabusId}
              />
            </div>
            {failed && (
              <p className={errorTextCls}>
                Could not load the classes.{" "}
                <button type="button" onClick={retry} className="underline underline-offset-2 cursor-pointer">
                  Try again
                </button>
              </p>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="demo-phone" className={fieldLabel}>
                WhatsApp number
              </label>
              <PhoneNumberInput
                id="demo-phone"
                country={details.country}
                onCountryChange={(country: CountryCode) => changeDetails("phone", { country })}
                value={details.phone}
                onChange={(phone) => changeDetails("phone", readPhone(phone))}
                error={errors.phone}
              />
              {errors.phone && <span className={errorTextCls}>{errors.phone}</span>}
            </div>

            <button type="submit" disabled={demoMutation.isPending} className={`${mainButton} mt-1`}>
              {demoMutation.isPending ? (
                <>
                  <Spinner /> Sending…
                </>
              ) : (
                "Book demo class"
              )}
            </button>
          </form>
        )}
      </BearFormShell>
    </div>
  );
};

export default BookDemoPage;
