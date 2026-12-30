import { useQuery } from "@tanstack/react-query";
import { getClassesList } from "../../../api/class.api";
import { getSyllabusList } from "../../../api/syllabus.api";
import { fetchSyllabusCatalog } from "../../faculty-form/utils/subject.utils";

const staleTime = 5 * 60 * 1000;

/** Syllabuses, classes and the subjects of the picked syllabus. Cached, so reopening is instant. */
export const useSubjectCatalog = (syllabusId: string) => {
  const syllabuses = useQuery({ queryKey: ["catalog", "syllabuses"], queryFn: getSyllabusList, staleTime });
  const classes = useQuery({ queryKey: ["catalog", "classes"], queryFn: getClassesList, staleTime });
  const variants = useQuery({
    queryKey: ["catalog", "variants", syllabusId],
    queryFn: () => fetchSyllabusCatalog(syllabusId, classes.data ?? []),
    enabled: !!syllabusId && !!classes.data,
    staleTime,
  });

  return {
    syllabuses: syllabuses.data ?? [],
    classes: classes.data ?? [],
    /** classId → subjects */
    byClass: variants.data ?? {},
    loading: syllabuses.isLoading || classes.isLoading,
    loadingSubjects: variants.isFetching,
  };
};
