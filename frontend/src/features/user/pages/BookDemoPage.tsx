import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getFacultyPublicProfile } from "../../../api/faculty.api";
import { createLead } from "../../../api/lead.api";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import { useBusinessInfo } from "../../../shared/utils/useBusinessInfo";
import { usePageTitle } from "../../../shared/utils/usePageTitle";
import { useScrollToTopOnChange } from "../../../shared/hooks/useScrollToTopOnChange";
import DemoDetailsForm from "../components/demo/DemoDetailsForm";
import {
  EMPTY_DEMO_DETAILS,
  toInternationalPhone,
  validateDemoDetails,
  type DemoDetails,
  type DemoErrors,
} from "../components/demo/demoDetails";
import BearFormShell from "../components/ui/BearFormShell";
import ChoiceGroup from "../components/ui/ChoiceGroup";
import CtaLink from "../components/ui/CtaLink";
import StepProgress from "../components/ui/StepProgress";
import { ArrowRight } from "../components/ui/Icons";
import { OTHER_SUBJECT, useDemoOptions } from "../hooks/useDemoOptions";

const PURPOSE_MAX = 200; // same limit as the API

/**
 * Ask for a demo class: syllabus → class → subject, then contact details.
 * Links can fill in the choices, e.g. /book-demo?facultyId=…&variantId=… from a tutor's profile.
 */
const BookDemoPage: React.FC = () => {
  usePageTitle("Book a Demo Class");
  const business = useBusinessInfo();
  const [params] = useSearchParams();
  const facultyId = params.get("facultyId") ?? "";
  const linkedVariant = params.get("variantId") ?? "";

  const [chosen, setChosen] = useState({
    syllabusId: params.get("syllabusId") ?? "",
    classId: params.get("classId") ?? "",
    variantId: linkedVariant,
  });
  // a link that already names the subject goes straight to the details
  const [step, setStep] = useState<"class" | "details">(linkedVariant ? "details" : "class");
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

  const { syllabuses, classes, subjects, syllabus, studentClass, subject, loading } = useDemoOptions(
    chosen,
    offerings,
    !tutorLoading,
  );
  const ready = !!syllabus && !!studentClass && !!subject;

  const demoMutation = useMutation({
    mutationFn: createLead,
    onError: (err) => setErrors((handleApiError(err) as DemoErrors | null) ?? {}),
  });

  const view = demoMutation.isSuccess ? "done" : step === "details" && ready ? "details" : "class";
  const topRef = useRef<HTMLDivElement>(null);
  useScrollToTopOnChange(topRef, view);

  const choose = (patch: Partial<typeof chosen>) => {
    setStep("class");
    setChosen((prev) => ({ ...prev, ...patch }));
  };

  const changeDetails = (patch: Partial<DemoDetails>) => {
    setDetails((prev) => ({ ...prev, ...patch }));
    setErrors((prev) => {
      const next = { ...prev };
      (Object.keys(patch) as (keyof DemoDetails)[]).forEach((key) => delete next[key]);
      return next;
    });
  };

  const submit = () => {
    if (!syllabus || !studentClass || !subject || demoMutation.isPending) return;
    const found = validateDemoDetails(details);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    demoMutation.mutate({
      type: "demo",
      purpose: `Demo class: ${subject.name}${tutor ? ` with ${tutor.name}` : ""}`.slice(0, PURPOSE_MAX),
      name: details.name.trim(),
      phone: toInternationalPhone(details),
      email: details.email.trim() || null,
      message: details.message.trim() || null,
      syllabusId: syllabus.id,
      syllabusName: syllabus.name,
      classId: studentClass.id,
      className: studentClass.name,
      subjectName: subject.name,
      preferredDays: details.preferredDays || null,
      preferredTime: details.preferredTime || null,
      facultyId: tutor?.id ?? null,
      facultyName: tutor?.name ?? null,
    });
  };

  const summary = [syllabus?.name, studentClass?.name, subject?.name].filter(Boolean).join(" · ");
  const bear = {
    class: {
      tag: "STEP 1 OF 2",
      pose: "guide",
      says: !syllabus
        ? "Hi! Which syllabus are you studying?"
        : !studentClass
          ? "Nice choice! Now tell me your class."
          : !subject
            ? "Which subject would you like to try?"
            : "Great! Press Continue and tell us how to reach you.",
    },
    details: { tag: "STEP 2 OF 2", pose: "phone", says: "Almost done! Where can we contact you?" },
    done: { tag: "REQUEST SENT", pose: "celebrate", says: "Yay! See you in class." },
  }[view] as { tag: string; pose: "guide" | "phone" | "celebrate"; says: string };

  return (
    <div ref={topRef} className="scroll-mt-[72px]">
      <BearFormShell {...bear} compact>
        {view === "done" ? (
          <div className="my-auto flex flex-col gap-5" role="status">
            <h1 className="m-0 font-display font-extrabold text-[clamp(32px,4.4vw,48px)] leading-[1.02] tracking-[-0.04em] text-ml-deep">
              We've got your request!
            </h1>
            <p className="m-0 text-[17px] leading-relaxed text-ml-muted max-w-[32em]">
              We'll contact you on <strong className="text-ml-ink">{toInternationalPhone(details)}</strong> to arrange your demo
              class{tutor ? ` with ${tutor.name}` : ""}.
            </p>
            <p className="m-0 self-start px-4 py-3 rounded-[18px] bg-ml-mist font-extrabold text-ml-ink">{summary}</p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3">
              <CtaLink to="/book-tutor">
                Browse tutors
                <ArrowRight className="w-[18px] h-[18px]" />
              </CtaLink>
              <a
                href={business.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-[52px] px-6 rounded-full border-2 border-ml-line font-extrabold text-[15px] text-ml-deep inline-flex items-center justify-center gap-2 hover:border-[#25D366] transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-[#25D366]" aria-hidden="true" />
                Chat on WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2.5">
              <h1 className="m-0 font-display font-extrabold text-[clamp(32px,4.4vw,48px)] leading-[1.02] tracking-[-0.04em] text-ml-deep break-words">
                Book a Demo Class
                {tutor && <span className="block text-ml-coral text-[0.72em] leading-[1.15] mt-1">with {tutor.name}</span>}
              </h1>
              <p className="m-0 text-base leading-relaxed text-ml-muted max-w-[32em]">
                {view === "class"
                  ? "Tell us what you're studying. It takes less than a minute."
                  : "We'll contact you to fix a time that suits you."}
              </p>
            </div>

            <StepProgress
              steps={[
                { label: "Syllabus", done: !!syllabus, active: !syllabus },
                { label: "Class", done: !!studentClass, active: !!syllabus && !studentClass },
                { label: "Subject", done: ready, active: !!studentClass && !ready },
                { label: "Details", done: false, active: view === "details" },
              ]}
            />

            {view === "class" ? (
              <>
                <ChoiceGroup
                  legend="Syllabus"
                  tone="violet"
                  options={syllabuses}
                  value={syllabus?.id ?? ""}
                  onChange={(syllabusId) => choose({ syllabusId })}
                  loading={loading.syllabus}
                  emptyText="No syllabus available right now."
                />
                <ChoiceGroup
                  legend="Class / Grade"
                  layout="tile"
                  options={classes}
                  value={studentClass?.id ?? ""}
                  onChange={(classId) => choose({ classId })}
                  loading={loading.class}
                  lockedHint={syllabus ? undefined : "(pick a syllabus first)"}
                  emptyText="No classes available right now."
                />
                <ChoiceGroup
                  legend="Subject"
                  options={subjects}
                  value={subject?.id ?? ""}
                  onChange={(variantId) => choose({ variantId })}
                  loading={loading.subject}
                  lockedHint={studentClass ? undefined : "(pick a class first)"}
                />
                <button
                  type="button"
                  onClick={() => setStep("details")}
                  disabled={!ready}
                  className={`h-[58px] rounded-[18px] font-extrabold text-base flex items-center justify-center gap-2.5 transition-all duration-[250ms] ${
                    ready ? "bg-ml-coral text-ml-deep cursor-pointer hover:-translate-y-0.5" : "bg-[#EEEAF5] text-[#8E86A3] cursor-not-allowed"
                  }`}
                >
                  Continue
                  <ArrowRight className="w-[18px] h-[18px]" />
                </button>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2.5 pl-4 pr-2 py-2 rounded-[18px] bg-ml-mist">
                  <span className="min-w-0 font-extrabold text-ml-ink break-words">{summary}</span>
                  <button
                    type="button"
                    onClick={() => setStep("class")}
                    className="h-10 px-4 rounded-full bg-white text-ml-deep text-sm font-extrabold cursor-pointer hover:bg-ml-lav transition-colors"
                  >
                    Change
                  </button>
                </div>
                <DemoDetailsForm
                  value={details}
                  errors={errors}
                  onChange={changeDetails}
                  onSubmit={submit}
                  submitting={demoMutation.isPending}
                  messagePlaceholder={
                    subject?.id === OTHER_SUBJECT.id ? "Which subject do you need?" : "Anything you'd like us to know"
                  }
                />
              </>
            )}
          </>
        )}
      </BearFormShell>
    </div>
  );
};

export default BookDemoPage;
