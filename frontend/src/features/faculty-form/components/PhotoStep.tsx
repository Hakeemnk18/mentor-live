import FacultyImageField from "../../admin/components/FacultyImageField";
import type { FacultyForm } from "../hooks/useFacultyForm";
import { FormSection } from "./FormParts";

/** Step 2: the teacher's photo. Uploaded when the form is saved. */
export default function PhotoStep({ form }: { form: FacultyForm }) {
  return (
    <FormSection>
      <p className="text-sm font-medium text-gray-700">
        Faculty photo<span className="text-[#FF6B5E] ml-0.5" aria-hidden>*</span>
      </p>
      <FacultyImageField
        value={form.imageUrl}
        name={form.name}
        error={form.errors.image}
        onChange={(file, url) => form.setImage(file, url)}
        onError={form.setImageError}
      />
    </FormSection>
  );
}
