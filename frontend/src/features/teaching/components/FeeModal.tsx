import { useState } from "react";
import { AdminButton, AdminField, AdminModal, adminInputCls } from "../../admin/components/ui";
import { FEE_MAX, FEE_MIN, feeProblem } from "../../faculty-form/utils/faculty.rules";
import type { TeachingSubject } from "../types";

/** Change the fee of one subject */
export default function FeeModal({
  subject,
  note,
  saving,
  onSave,
  onClose,
}: {
  subject: TeachingSubject;
  /** e.g. "The admin approves it before students see it." */
  note: string;
  saving: boolean;
  onSave: (price: number) => void;
  onClose: () => void;
}) {
  const [value, setValue] = useState(String(subject.nextPrice ?? subject.price));
  const [error, setError] = useState("");

  const save = () => {
    const price = Number(value);
    const problem = feeProblem(price);
    if (problem) return setError(problem);
    onSave(price);
  };

  return (
    <AdminModal
      open
      size="sm"
      title="Change fee"
      description={subject.label}
      onClose={() => !saving && onClose()}
      footer={
        <>
          <AdminButton variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </AdminButton>
          <AdminButton onClick={save} loading={saving} disabled={Number(value) === (subject.nextPrice ?? subject.price)}>
            Save fee
          </AdminButton>
        </>
      }
    >
      <p className="m-0 mb-3 text-sm text-[#655B7E]">
        Fee now: <b className="text-[#2A1650]">₹{subject.price}/hr</b>
      </p>
      <AdminField label="New fee per hour (₹)" required error={error} hint={`₹${FEE_MIN} to ₹${FEE_MAX}`}>
        <input
          type="number"
          inputMode="numeric"
          min={FEE_MIN}
          max={FEE_MAX}
          value={value}
          onChange={(e) => { setValue(e.target.value); setError(""); }}
          className={adminInputCls(!!error)}
        />
      </AdminField>
      <p className="mt-3 mb-0 text-xs text-gray-500">{note}</p>
    </AdminModal>
  );
}
