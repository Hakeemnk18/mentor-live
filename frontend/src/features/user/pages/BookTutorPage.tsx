import { usePageTitle } from "../../../shared/utils/usePageTitle";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getSyllabusList } from "../../../api/syllabus.api";
import { getClassesList } from "../../../api/class.api";
import { buildBookDemoPath } from "../../../shared/utils/demoLink";
import BearFormShell from "../components/ui/BearFormShell";
import ChoiceGroup from "../components/ui/ChoiceGroup";
import StepProgress from "../components/ui/StepProgress";
import { ArrowRight } from "../components/ui/Icons";

const BookTutorPage: React.FC = () => {
  usePageTitle("Book a Tutor");
  const [syllabusId, setSyllabusId] = useState("");
  const [classId, setClassId] = useState("");
  const navigate = useNavigate();

  /* ── Fetch syllabus list ── */
  const { data: syllabusData, isLoading: syllabusLoading } = useQuery({
    queryKey: ["user-syllabus"],
    queryFn: () => getSyllabusList(),
  });

  /* ── Fetch classes (enabled after syllabus) ── */
  const { data: classData, isLoading: classLoading } = useQuery({
    queryKey: ["user-classes", syllabusId],
    queryFn: () => getClassesList(),
    enabled: !!syllabusId,
  });

  const syllabuses = syllabusData ?? [];
  const classes = classData ?? [];

  const handleSyllabusChange = (val: string) => {
    setSyllabusId(val);
    setClassId("");
  };

  const handleFindFaculty = () => {
    const syllabusName = syllabuses.find((s) => s._id === syllabusId)?.name ?? "";
    const className = classes.find((c) => c._id === classId)?.name ?? "";
    navigate("/faculty", { state: { syllabusId, classId, syllabusName, className } });
  };

  const handleFindChapters = () => {
    const syllabusName = syllabuses.find((s) => s._id === syllabusId)?.name ?? "";
    const className = classes.find((c) => c._id === classId)?.name ?? "";
    navigate("/chapters", { state: { syllabusId, classId, syllabusName, className } });
  };

  const ready = !!syllabusId && !!classId;
  const stepTag = !syllabusId ? "STEP 1 OF 3" : !classId ? "STEP 2 OF 3" : "STEP 3 OF 3";
  const bearSays = !syllabusId
    ? "Hi! Which syllabus are you studying? Pick one to get started."
    : !classId
      ? "Nice choice! Now tell me your class."
      : "Perfect! Find a faculty, or browse chapters for something specific.";

  const steps = [
    { label: "Syllabus", done: !!syllabusId, active: !syllabusId },
    { label: "Class", done: !!classId, active: !!syllabusId && !classId },
    { label: "Search", done: false, active: ready },
  ];

  return (
    <BearFormShell tag={stepTag} says={bearSays} pose={ready ? "celebrate" : "guide"}>
      <div className="flex flex-col gap-2.5">
        <h1 className="m-0 font-display font-extrabold text-[clamp(32px,4.4vw,48px)] leading-[1.02] tracking-[-0.04em] text-ml-deep">
          Find Your Perfect
          <br />
          <span className="text-ml-violet">Learning Match</span>
        </h1>
        <p className="m-0 text-base leading-relaxed text-ml-muted max-w-[32em]">
          Tell us what you're studying, and we'll pair you with the best specialized faculty in the field
        </p>
      </div>

      <StepProgress steps={steps} />

      <ChoiceGroup
        legend="Syllabus"
        tone="violet"
        options={syllabuses.map((s) => ({ id: s._id, name: s.name }))}
        value={syllabusId}
        onChange={handleSyllabusChange}
        loading={syllabusLoading}
        emptyText="No syllabus available right now."
      />
      <ChoiceGroup
        legend="Class / Grade"
        layout="tile"
        options={classes.map((c) => ({ id: c._id, name: c.name }))}
        value={classId}
        onChange={setClassId}
        loading={classLoading}
        lockedHint={syllabusId ? undefined : "(pick a syllabus first)"}
        emptyText="No classes available right now."
      />

      {/* Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
        <button
          type="button"
          onClick={handleFindFaculty}
          disabled={!ready}
          className={`h-[58px] rounded-[18px] font-extrabold text-base tracking-[0.04em] flex items-center justify-center gap-2.5 transition-all duration-[250ms] ${
            ready ? "bg-ml-violet text-white cursor-pointer hover:-translate-y-0.5" : "bg-[#EEEAF5] text-[#8E86A3] cursor-not-allowed"
          }`}
        >
          FIND FACULTY
          <ArrowRight className="w-[18px] h-[18px]" />
        </button>
        <button
          type="button"
          onClick={handleFindChapters}
          disabled={!ready}
          className={`h-[58px] rounded-[18px] font-extrabold text-base tracking-[0.04em] flex items-center justify-center gap-2.5 transition-all duration-[250ms] ${
            ready ? "bg-ml-coral text-ml-deep cursor-pointer hover:-translate-y-0.5" : "bg-[#EEEAF5] text-[#8E86A3] cursor-not-allowed"
          }`}
        >
          FIND CHAPTERS
          <ArrowRight className="w-[18px] h-[18px]" />
        </button>
      </div>

      <p className="m-0 text-center text-sm font-semibold text-ml-muted">
        Want to try first?{" "}
        <Link to={buildBookDemoPath({ syllabusId, classId })} className="font-extrabold text-ml-deep underline decoration-ml-coral decoration-2 underline-offset-4">
          Book a demo class
        </Link>
      </p>
    </BearFormShell>
  );
};

export default BookTutorPage;
