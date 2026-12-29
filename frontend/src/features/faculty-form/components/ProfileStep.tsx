import { AdminToggle, adminInputCls } from "../../admin/components/ui";
import type { FacultyForm } from "../hooks/useFacultyForm";
import { FormField, FormSection } from "./FormParts";

/** Step 1: who the teacher is. Demo class and the home-page switch only show when the form asks for them. */
export default function ProfileStep({ form }: { form: FacultyForm }) {
  const { errors, clearFieldError } = form;
  return (
    <FormSection>
      <p className="text-xs text-gray-500">
        Fields marked <span className="text-[#FF6B5E] ml-0.5">*</span> are required.
      </p>

      <FormField
        label="Full name"
        required={!form.options.lockName}
        hint={form.options.lockName ? "To change your name, please contact us" : undefined}
        error={errors.name}
      >
        <input
          value={form.name}
          onChange={(e) => { form.setName(e.target.value); clearFieldError("name"); }}
          maxLength={100}
          placeholder="e.g. Neha Thomas"
          disabled={form.options.lockName}
          className={adminInputCls(!!errors.name) + " disabled:bg-gray-50 disabled:text-gray-500"}
        />
      </FormField>

      <FormField
        label="Degrees & certificates"
        required
        hint="Separate each one with a comma"
        error={errors.qualifications}
      >
        <input
          value={form.qualifications}
          onChange={(e) => { form.setQualifications(e.target.value); clearFieldError("qualifications"); }}
          maxLength={300}
          placeholder="e.g. MSc Physics, B.Ed"
          className={adminInputCls(!!errors.qualifications)}
        />
      </FormField>

      <FormField label="About the teacher" required hint="Shown on their card and profile page" error={errors.description}>
        <textarea
          value={form.description}
          onChange={(e) => { form.setDescription(e.target.value); clearFieldError("description"); }}
          rows={3}
          maxLength={500}
          placeholder="e.g. 8 years teaching Physics for Class 9–12, focused on concepts and board exam preparation."
          className={adminInputCls(!!errors.description) + " resize-none"}
        />
        <div className="flex justify-end mt-0.5">
          <span className={`text-xs ${form.description.length > 470 ? "text-red-500" : "text-gray-400"}`}>
            {form.description.length}/500
          </span>
        </div>
      </FormField>

      {form.options.demoClass && (
        <FormField
          label="Demo class video link"
          required={!form.options.demoClassOptional}
          hint="A YouTube link students can watch before booking"
          error={errors.demoClass}
        >
          <input
            value={form.demoClass}
            onChange={(e) => { form.setDemoClass(e.target.value); clearFieldError("demoClass"); }}
            placeholder="https://youtu.be/..."
            className={adminInputCls(!!errors.demoClass)}
          />
        </FormField>
      )}

      {form.options.featured && (
        <AdminToggle
          label="Show on home page"
          description={
            form.isFeatured
              ? "Appears in “Meet Our Top Faculty” on the home page (max 8 at a time)"
              : "Not shown on the home page — turn on to feature this teacher"
          }
          checked={form.isFeatured}
          onChange={form.setIsFeatured}
        />
      )}
    </FormSection>
  );
}
