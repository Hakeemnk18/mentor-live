import { useQuery } from "@tanstack/react-query";
import { getSyllabusList } from "../../../api/syllabus.api";
import { getClassesList } from "../../../api/class.api";
import { getSubjectVariants } from "../../../api/chapter.api";
import type { Choice } from "../components/ui/ChoiceGroup";

/** One subject a tutor teaches, as given by their public profile */
export type DemoOffering = {
  variantId: string;
  subjectName: string;
  className: string;
  syllabusName: string;
  classId?: string;
  syllabusId?: string;
};

type Chosen = { syllabusId: string; classId: string; variantId: string };

/** Always offered on the general form, so a student is never stuck when their subject isn't listed */
export const OTHER_SUBJECT: Choice = { id: "other", name: "Other subject" };

const offeringSyllabus = (o: DemoOffering): Choice => ({ id: o.syllabusId ?? o.syllabusName, name: o.syllabusName });
const offeringClass = (o: DemoOffering): Choice => ({ id: o.classId ?? o.className, name: o.className });

const unique = (choices: Choice[]) => [...new Map(choices.map((c) => [c.id, c])).values()];

/** The chosen option if it is still in the list; when there is only one option it is chosen already */
const resolve = (options: Choice[], id: string): Choice | undefined =>
  options.find((o) => o.id === id) ?? (options.length === 1 ? options[0] : undefined);

/**
 * Syllabus → class → subject choices for the demo form.
 * With `offerings` (a demo with one tutor) only what that tutor teaches is listed;
 * without it the whole catalogue is loaded step by step.
 */
export function useDemoOptions(chosen: Chosen, offerings: DemoOffering[] | undefined, enabled = true) {
  const general = enabled && !offerings;

  const syllabusQuery = useQuery({
    queryKey: ["user-syllabus"],
    queryFn: () => getSyllabusList(),
    enabled: general,
  });
  const syllabuses = offerings
    ? unique(offerings.map(offeringSyllabus))
    : (syllabusQuery.data ?? []).map((s) => ({ id: s._id, name: s.name }));
  const syllabus = resolve(syllabuses, chosen.syllabusId);

  const classQuery = useQuery({
    queryKey: ["user-classes", syllabus?.id],
    queryFn: () => getClassesList(),
    enabled: general && !!syllabus,
  });
  const inSyllabus = offerings?.filter((o) => offeringSyllabus(o).id === syllabus?.id);
  const classes = inSyllabus
    ? unique(inSyllabus.map(offeringClass))
    : (classQuery.data ?? []).map((c) => ({ id: c._id, name: c.name }));
  const studentClass = syllabus && resolve(classes, chosen.classId);

  const subjectQuery = useQuery({
    queryKey: ["subject-variants", syllabus?.id, studentClass?.id],
    queryFn: () => getSubjectVariants({ syllabusId: syllabus!.id, classId: studentClass!.id }),
    enabled: general && !!syllabus && !!studentClass,
  });
  const subjects = inSyllabus
    ? inSyllabus.filter((o) => offeringClass(o).id === studentClass?.id).map((o) => ({ id: o.variantId, name: o.subjectName }))
    : [...(subjectQuery.data ?? []).map((s) => ({ id: s._id, name: s.subjectName })), OTHER_SUBJECT];
  const subject = studentClass && !subjectQuery.isLoading ? resolve(subjects, chosen.variantId) : undefined;

  return {
    syllabuses,
    classes,
    subjects,
    syllabus,
    studentClass,
    subject,
    loading: {
      syllabus: !enabled || syllabusQuery.isLoading,
      class: classQuery.isLoading,
      subject: subjectQuery.isLoading,
    },
  };
}
