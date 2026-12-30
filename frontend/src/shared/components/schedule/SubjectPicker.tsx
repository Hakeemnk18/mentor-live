import { AdminSelect } from "../../../features/admin/components/ui";

/** Dropdown to choose a subject. Stays one line high however many subjects there are. */
export default function SubjectPicker({
  subjects,
  value,
  onChange,
}: {
  subjects: { id: string; label: string; classes: number }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <AdminSelect
      label="Subject"
      className="w-full sm:max-w-sm"
      searchable={subjects.length > 6}
      value={value}
      onChange={onChange}
      options={subjects.map((s) => ({ value: s.id, label: `${s.label} (${s.classes})` }))}
    />
  );
}
