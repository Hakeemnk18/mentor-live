import type { CountryCode } from "libphonenumber-js";
import { PREFERRED_DAYS_LABELS, PREFERRED_TIME_LABELS } from "../../../../shared/utils/leadLabels";
import type { PreferredDays, PreferredTime } from "../../../../shared/types/lead.types";
import ChoiceGroup from "../ui/ChoiceGroup";
import PhoneNumberInput from "../ui/PhoneNumberInput";
import { Spinner } from "../ui/Icons";
import { errorTextCls, fieldCls, labelCls } from "../ui/formStyles";
import { readPhone, type DemoDetails, type DemoErrors } from "./demoDetails";

const toChoices = <K extends string>(labels: Record<K, string>) =>
  (Object.keys(labels) as K[]).map((id) => ({ id, name: labels[id] }));
const DAY_CHOICES = toChoices<PreferredDays>(PREFERRED_DAYS_LABELS);
const TIME_CHOICES = toChoices<PreferredTime>(PREFERRED_TIME_LABELS);

type Props = {
  value: DemoDetails;
  errors: DemoErrors;
  onChange: (patch: Partial<DemoDetails>) => void;
  onSubmit: () => void;
  submitting: boolean;
  messagePlaceholder: string;
};

const Optional = () => <span className="font-semibold tracking-normal normal-case text-ml-muted">(optional)</span>;

/** Second step of the demo form: when, and how to reach the student. */
const DemoDetailsForm: React.FC<Props> = ({ value, errors, onChange, onSubmit, submitting, messagePlaceholder }) => (
  <form
    noValidate
    onSubmit={(e) => {
      e.preventDefault();
      onSubmit();
    }}
    className="flex flex-col gap-5"
  >
    <label className="flex flex-col gap-1.5">
      <span className={labelCls}>Student name *</span>
      <input
        value={value.name}
        onChange={(e) => onChange({ name: e.target.value })}
        placeholder="e.g. Arjun Kumar"
        autoComplete="name"
        maxLength={100}
        aria-invalid={!!errors.name}
        className={fieldCls(errors.name)}
      />
      {errors.name && <p className={errorTextCls}>{errors.name}</p>}
    </label>

    <div className="flex flex-col gap-1.5">
      <label htmlFor="demo-phone" className={labelCls}>
        WhatsApp number *
      </label>
      <PhoneNumberInput
        id="demo-phone"
        country={value.country}
        onCountryChange={(country: CountryCode) => onChange({ country, phone: value.phone })}
        value={value.phone}
        onChange={(phone) => onChange(readPhone(phone))}
        error={errors.phone}
      />
      {errors.phone && <p className={errorTextCls}>{errors.phone}</p>}
    </div>

    <div className="grid sm:grid-cols-2 gap-x-4 gap-y-5">
      <ChoiceGroup
        legend="Best days"
        note="(optional)"
        layout="chip"
        options={DAY_CHOICES}
        value={value.preferredDays}
        // pressing the chosen one again clears it
        onChange={(id) => onChange({ preferredDays: id === value.preferredDays ? "" : id })}
      />
      <ChoiceGroup
        legend="Best time"
        note="(optional)"
        layout="chip"
        options={TIME_CHOICES}
        value={value.preferredTime}
        onChange={(id) => onChange({ preferredTime: id === value.preferredTime ? "" : id })}
      />
    </div>

    <label className="flex flex-col gap-1.5">
      <span className={labelCls}>
        Email <Optional />
      </span>
      <input
        type="email"
        value={value.email}
        onChange={(e) => onChange({ email: e.target.value })}
        placeholder="you@example.com"
        autoComplete="email"
        aria-invalid={!!errors.email}
        className={fieldCls(errors.email)}
      />
      {errors.email && <p className={errorTextCls}>{errors.email}</p>}
    </label>

    <label className="flex flex-col gap-1.5">
      <span className={labelCls}>
        Message <Optional />
      </span>
      <textarea
        value={value.message}
        onChange={(e) => onChange({ message: e.target.value })}
        placeholder={messagePlaceholder}
        rows={2}
        maxLength={500}
        className="w-full rounded-2xl border-2 border-ml-line focus:border-ml-violet px-4 py-3 text-base text-ml-ink outline-none resize-none transition-colors placeholder:text-[#A39CB5]"
      />
    </label>

    <button
      type="submit"
      disabled={submitting}
      className="h-[58px] rounded-[18px] bg-ml-coral text-ml-deep font-extrabold text-base flex items-center justify-center gap-2.5 cursor-pointer transition-all duration-[250ms] hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed"
    >
      {submitting ? (
        <>
          <Spinner /> Sending…
        </>
      ) : (
        "Book my demo class"
      )}
    </button>
  </form>
);

export default DemoDetailsForm;
