import { AdminSelect } from "../../../admin/components/ui";
import { errorTextCls } from "./formStyles";

type Props = {
  label: string;
  placeholder: string;
  options: readonly { id: string; name: string }[];
  value: string;
  onChange: (id: string) => void;
  loading?: boolean;
  error?: string;
};

/** Labelled dropdown for the public forms: the shared brand dropdown in the size of the other fields. */
const SelectField: React.FC<Props> = ({ label, placeholder, options, value, onChange, loading = false, error }) => (
  <div className="flex flex-col gap-1.5 min-w-0">
    <span className="text-sm font-bold text-ml-ink">{label}</span>
    <AdminSelect
      size="lg"
      label={label}
      placeholder={loading ? "Loading…" : placeholder}
      emptyText="Nothing available right now"
      options={options.map((o) => ({ value: o.id, label: o.name }))}
      value={value}
      onChange={onChange}
      disabled={loading}
      error={error}
    />
    {error && <span className={errorTextCls}>{error}</span>}
  </div>
);

export default SelectField;
