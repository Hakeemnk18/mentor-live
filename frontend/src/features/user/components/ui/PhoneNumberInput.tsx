import { getCountries, getCountryCallingCode } from "libphonenumber-js";
import type { CountryCode } from "libphonenumber-js";
import { AdminSelect } from "../../../admin/components/ui";
import { fieldCls } from "./formStyles";

/* Countries most of our students book from appear first; the rest follow A–Z. */
const PRIORITY: CountryCode[] = ["IN", "AE", "SA", "QA", "OM", "KW", "BH", "GB", "US"];

const regionName = (() => {
  try {
    const dn = new Intl.DisplayNames(["en"], { type: "region" });
    return (c: string) => dn.of(c) ?? c;
  } catch {
    return (c: string) => c;
  }
})();

/** 🇮🇳-style flag from an ISO country code */
const flag = (c: string) => String.fromCodePoint(...[...c.toUpperCase()].map((ch) => 0x1f1a5 + ch.charCodeAt(0)));

const ALL = getCountries()
  .map((c) => ({ code: c, name: regionName(c), dial: getCountryCallingCode(c) }))
  .sort((a, b) => a.name.localeCompare(b.name));
const COUNTRY_OPTIONS = [
  ...PRIORITY.map((c) => ALL.find((x) => x.code === c)!).filter(Boolean),
  ...ALL.filter((x) => !PRIORITY.includes(x.code)),
].map((c) => ({ value: c.code, label: `${flag(c.code)} ${c.name}`, hint: `+${c.dial}` }));

type Props = {
  id?: string;
  country: CountryCode;
  onCountryChange: (c: CountryCode) => void;
  /** number as typed (national digits, or a full +number which switches the country) */
  value: string;
  onChange: (v: string) => void;
  error?: string;
};

/** Country code picker + phone number, styled like the other booking fields. Works for every country. */
export default function PhoneNumberInput({ id, country, onCountryChange, value, onChange, error }: Props) {
  return (
    <div className="flex gap-2">
      <div className="flex-shrink-0 w-[116px]">
        <AdminSelect
          size="lg"
          label="Country code"
          options={COUNTRY_OPTIONS}
          value={country}
          onChange={onCountryChange}
          selectedLabel={`${flag(country)} +${getCountryCallingCode(country)}`}
          menuMinWidth={300}
          searchable
          emptyText="No country found"
          error={error}
        />
      </div>
      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d+\s()-]/g, ""))}
        placeholder="Phone number"
        className={`${fieldCls(error)} flex-1 min-w-0`}
      />
    </div>
  );
}
