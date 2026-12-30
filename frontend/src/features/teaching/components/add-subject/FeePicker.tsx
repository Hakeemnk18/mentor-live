import { FEE_MAX, FEE_MIN } from "../../../faculty-form/utils/faculty.rules";
import { feeOf, usesOneFee, type Pick } from "../../utils/pick";
import ChoiceCards from "../ChoiceCards";

const QUICK_FEES = [200, 300, 400, 500, 750, 1000];

/** Fee per hour: one for every picked class, or one for each */
export default function FeePicker({
  value,
  onChange,
}: {
  value: Pick;
  onChange: (next: Pick) => void;
}) {
  const picked = value.classes;
  const oneFee = usesOneFee(value);

  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-xs font-semibold text-gray-600">
        Fee per hour <span className="font-normal text-gray-400">(₹{FEE_MIN} to ₹{FEE_MAX})</span>
      </p>

      {picked.length > 1 && (
        <ChoiceCards
          label="Fee type"
          value={value.sameFee ? "same" : "each"}
          options={[
            { value: "same", title: `Same fee for all ${picked.length} classes` },
            { value: "each", title: "Different fee for each class" },
          ]}
          onPick={(choice) => onChange({ ...value, sameFee: choice === "same" })}
        />
      )}

      {oneFee ? (
        <div className="flex flex-wrap items-center gap-2">
          <FeeInput label="Fee per hour" value={value.fee} onChange={(fee) => onChange({ ...value, fee })} />
          {QUICK_FEES.map((amount) => {
            const on = Number(value.fee) === amount;
            return (
              <button
                key={amount}
                type="button"
                aria-pressed={on}
                onClick={() => onChange({ ...value, fee: String(amount) })}
                className={`h-8 px-3 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                  on ? "bg-[#6D35D9] border-[#6D35D9] text-white" : "bg-white border-[#E4DDF2] text-[#655B7E] hover:border-[#6D35D9]"
                }`}
              >
                ₹{amount}
              </button>
            );
          })}
        </div>
      ) : (
        <ul className="m-0 p-0 list-none rounded-xl border border-[#EFE9FA] divide-y divide-[#F0EBFA]">
          {picked.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="min-w-0 text-sm font-semibold text-[#2A1650]">{c.name}</span>
              <FeeInput
                label={`Fee per hour for ${c.name}`}
                value={feeOf(value, c.id)}
                onChange={(fee) => onChange({ ...value, fees: { ...value.fees, [c.id]: fee } })}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FeeInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <span className="inline-flex items-center h-10 px-3 rounded-xl border border-[#E4DDF2] bg-white text-sm focus-within:border-[#6D35D9] focus-within:ring-[3px] focus-within:ring-[#6D35D9]/15">
      <span className="text-gray-500">₹</span>
      <input
        type="number"
        inputMode="numeric"
        min={FEE_MIN}
        max={FEE_MAX}
        aria-label={label}
        value={value}
        placeholder="500"
        onChange={(e) => onChange(e.target.value)}
        className="w-16 px-1.5 bg-transparent text-[#2A1650] font-semibold tabular-nums placeholder:font-normal placeholder:text-gray-300 focus:outline-none"
      />
      <span className="text-xs text-gray-400">/hr</span>
    </span>
  );
}
