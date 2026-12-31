import { useQuery } from "@tanstack/react-query";
import { getSyllabusList } from "../../../api/syllabus.api";
import { getClassesList } from "../../../api/class.api";
import { getSubjectVariants } from "../../../api/chapter.api";

type Choice = { id: string; name: string };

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

const offeringSyllabus = (o: DemoOffering): Choice => ({ id: o.syllabusId ?? o.syllabusName, name: o.syllabusName });
const offeringClass = (o: DemoOffering): Choice => ({ id: o.classId ?? o.className, name: o.className });

const unique = (choices: Choice[]) => [...new Map(choices.map((c) => [c.id, c])).values()];

/** The chosen option if it is still in the list; when there is only one option it is chosen already */
const resolve = (options: Choice[], id: string): Choice | undefined =>
  options.find((o) => o.id === id) ?? (options.length === 1 ? options[0] : undefined);

/**
 * Class and syllabus choices for the demo form. With `offerings` (a demo with one tutor) only what
 * that tutor teaches is listed. The subject is never asked: it is known when the link names it, or
 * when the tutor teaches one subject in the chosen class.
 */
export function useDemoOptions(chosen: Chosen, offerings: DemoOffering[] | undefined, enabled = true) {
  const general = enabled && !offerings;

  const classQuery = useQuery({ queryKey: ["user-classes"], queryFn: () => getClassesList(), enabled: general });
  const syllabusQuery = useQuery({ queryKey: ["user-syllabus"], queryFn: () => getSyllabusList(), enabled: general });

  // a tutor's link may name only the subject; its class and syllabus are then chosen already
  const linked = offerings?.find((o) => o.variantId === chosen.variantId);

  const classes = offerings
    ? unique(offerings.map(offeringClass))
    : (classQuery.data ?? []).map((c) => ({ id: c._id, name: c.name }));
  const studentClass = resolve(classes, chosen.classId || (linked ? offeringClass(linked).id : ""));

  const inClass = offerings?.filter((o) => !studentClass || offeringClass(o).id === studentClass.id);
  const syllabuses = inClass
    ? unique(inClass.map(offeringSyllabus))
    : (syllabusQuery.data ?? []).map((s) => ({ id: s._id, name: s.name }));
  const syllabus = resolve(syllabuses, chosen.syllabusId || (linked ? offeringSyllabus(linked).id : ""));

  const subjectQuery = useQuery({
    queryKey: ["subject-variants", syllabus?.id, studentClass?.id],
    queryFn: () => getSubjectVariants({ syllabusId: syllabus!.id, classId: studentClass!.id }),
    enabled: general && !!chosen.variantId && !!syllabus && !!studentClass,
  });
  const subjects = inClass
    ? inClass.filter((o) => offeringSyllabus(o).id === syllabus?.id).map((o) => ({ id: o.variantId, name: o.subjectName }))
    : (subjectQuery.data ?? []).map((s) => ({ id: s._id, name: s.subjectName }));
  const subject =
    studentClass && syllabus
      ? offerings
        ? resolve(subjects, chosen.variantId)
        : subjects.find((s) => s.id === chosen.variantId)
      : undefined;

  return {
    classes,
    syllabuses,
    studentClass,
    syllabus,
    subject,
    loading: !enabled || classQuery.isLoading || syllabusQuery.isLoading,
    failed: classQuery.isError || syllabusQuery.isError,
    retry: () => {
      if (classQuery.isError) classQuery.refetch();
      if (syllabusQuery.isError) syllabusQuery.refetch();
    },
  };
}
