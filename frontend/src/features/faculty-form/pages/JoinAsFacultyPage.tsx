import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getClassesList } from "../../../api/class.api";
import { getSyllabusList } from "../../../api/syllabus.api";
import { submitFacultyApplication } from "../../../api/faculty.api";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import { useFacultyForm } from "../hooks/useFacultyForm";
import FacultyFormWizard from "../components/FacultyFormWizard";
import { PUBLIC_FORM_OPTIONS } from "../constants";

/**
 * Public page where a tutor applies to teach. Same steps as the admin form (minus the admin-only
 * fields), plus a contact step with a phone code. Submitting creates a pending request; an admin
 * accepts or rejects it on the Faculty Requests tab.
 */
export default function JoinAsFacultyPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const syllabusQuery = useQuery({ queryKey: ["join-faculty", "syllabus-list"], queryFn: getSyllabusList });
  const classQuery = useQuery({ queryKey: ["join-faculty", "class-list"], queryFn: getClassesList });
  const loading = syllabusQuery.isLoading || classQuery.isLoading;

  const form = useFacultyForm({
    open: true,
    mode: "create",
    syllabuses: syllabusQuery.data ?? [],
    classes: classQuery.data ?? [],
    options: PUBLIC_FORM_OPTIONS,
  });

  const handleSubmit = async () => {
    const payload = await form.buildPayload();
    if (!payload) return;
    try {
      setSubmitting(true);
      await submitFacultyApplication(payload);
      setSubmitted(true);
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#FAF8FE] px-3 sm:px-4 py-8">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-5">
          <h1 className="text-2xl font-bold text-[#2A1650]">Teach with us</h1>
          <p className="mt-1 text-sm text-gray-500">
            Tell us what you teach. Our team reviews every request before your profile goes live.
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-[#EFE9FA] overflow-hidden">
          {submitted ? (
            <div className="px-6 py-12 text-center space-y-2">
              <p className="text-lg font-semibold text-[#2A1650]">Thank you, your request is in</p>
              <p className="text-sm text-gray-500">
                We will email you once our team has reviewed it.
              </p>
            </div>
          ) : loading ? (
            <p className="px-6 py-12 text-center text-sm text-gray-400">Loading…</p>
          ) : (
            <div className="flex flex-col">
              <FacultyFormWizard
                form={form}
                saving={submitting}
                submitLabel="Send request"
                onCancel={() => navigate("/")}
                onSubmit={handleSubmit}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
