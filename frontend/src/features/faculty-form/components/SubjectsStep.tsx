import SearchableSelect from "../../../shared/components/SearchableSelect";
import type { FacultyForm } from "../hooks/useFacultyForm";
import type { SubjectBlock } from "../types";
import { FEE_MAX, FEE_MIN } from "../utils/faculty.rules";
import { FormSection } from "./FormParts";

/** Step 3: subjects, classes and fees. One card per "syllabus + subject"; "Add another subject" adds a card. */
export default function SubjectsStep({ form }: { form: FacultyForm }) {
  const { errors } = form;

  return (
    <FormSection>
      <div>
        <p className="text-sm font-medium text-gray-700">
          Subjects you teach<span className="text-[#FF6B5E] ml-0.5" aria-hidden>*</span>
        </p>
        <p className="text-xs text-gray-400 mt-0.5">
          Pick a syllabus and subject, tick the classes, then enter the fee per hour. Use “Add another subject” for the next one.
        </p>
      </div>
      {errors.subjects && <p className="text-xs text-red-500 mb-2">{errors.subjects}</p>}

      <div className="space-y-4">
        {form.blocks.map((b, idx) => (
          <SubjectCard key={b.id} form={form} block={b} index={idx} />
        ))}
      </div>

      <button
        type="button"
        onClick={form.addBlock}
        className="mt-3 inline-flex items-center h-9 px-4 rounded-full text-sm font-semibold text-[#6D35D9] bg-[#F4F1FA] hover:bg-[#EDE6FB]"
      >
        + Add another subject
      </button>
    </FormSection>
  );
}

/** One subject block: syllabus, subject, classes, fee */
function SubjectCard({ form, block: b, index: idx }: { form: FacultyForm; block: SubjectBlock; index: number }) {
  const { clearFieldError } = form;
  const rupee = String.fromCharCode(8377);
  const subjectOptions = b.syllabusId ? form.subjectsForSyllabus(b.syllabusId) : [];
  const loadingCatalog = form.isCatalogLoading(b.syllabusId);
  const dupes = form.duplicateClasses(b);
  const picked = b.classIds.filter((c) => form.classAvailable(b, c));

  return (
    <div className="rounded-xl border border-[#E4DDF2] bg-[#FAF8FE] p-3 sm:p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="m-0 text-xs font-semibold text-gray-500">
          Subject {idx + 1}
          {b.subjectName && b.syllabusId && (
            <span className="ml-1.5 font-normal text-gray-400">
              · {b.subjectName} · {form.syllabusName(b.syllabusId)}
            </span>
          )}
        </p>
        {form.blocks.length > 1 && (
          <button type="button" onClick={() => form.removeBlock(b.id)} className="text-xs font-medium text-red-500 hover:text-red-700">
            Remove
          </button>
        )}
      </div>

      {/* Syllabus + subject */}
      <div className="grid grid-cols-2 gap-2">
        <SearchableSelect
          value={b.syllabusId}
          onChange={(v) => { form.setBlockSyllabus(b.id, v); clearFieldError("subjects"); }}
          options={form.syllabuses.map((s) => ({ value: s._id, label: s.name }))}
          placeholder="Syllabus"
        />
        <SearchableSelect
          value={b.subjectName}
          onChange={(v) => { form.setBlockSubject(b.id, v); clearFieldError("subjects"); }}
          options={subjectOptions.map((n) => ({ value: n, label: n }))}
          placeholder={!b.syllabusId ? "Select syllabus first" : loadingCatalog ? "Loading subjects…" : "Subject"}
          disabled={!b.syllabusId || loadingCatalog}
        />
      </div>
      {b.syllabusId && !loadingCatalog && subjectOptions.length === 0 && (
        <p className="m-0 text-xs text-gray-400">No subjects are set up for this syllabus yet (Admin → Subjects).</p>
      )}

      {/* Classes */}
      {b.syllabusId && b.subjectName && (
        <div>
          <p className="m-0 mb-1.5 text-xs text-gray-500">
            Classes<span className="text-[#FF6B5E] ml-0.5" aria-hidden>*</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {form.classes.map((c) => {
              const available = form.classAvailable(b, c._id);
              const on = b.classIds.includes(c._id);
              return (
                <button
                  key={c._id}
                  type="button"
                  aria-pressed={on}
                  disabled={!available && !on}
                  title={available ? "" : `${b.subjectName} is not set up for ${c.name} (${form.syllabusName(b.syllabusId)})`}
                  onClick={() => { form.toggleBlockClass(b.id, c._id); clearFieldError("subjects"); }}
                  className={`h-8 px-3 rounded-full text-xs font-semibold border transition-colors ${
                    on
                      ? "bg-[#6D35D9] border-[#6D35D9] text-white"
                      : available
                        ? "bg-white border-[#E4DDF2] text-[#655B7E] hover:border-[#6D35D9] hover:text-[#6D35D9] cursor-pointer"
                        : "bg-white border-dashed border-[#E4DDF2] text-gray-300 cursor-not-allowed"
                  }`}
                >
                  {on ? "✓ " : ""}{c.name}
                </button>
              );
            })}
          </div>
          {dupes.length > 0 && (
            <p className="m-0 mt-1.5 text-xs text-amber-600">
              {dupes.map(form.className).join(", ")} already added in an earlier block — it is saved once.
            </p>
          )}
        </div>
      )}

      {/* Fee */}
      {picked.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-gray-500">Fee per hour<span className="text-[#FF6B5E] ml-0.5" aria-hidden>*</span></span>
            <span className="text-gray-500 text-xs">{rupee}</span>
            <input
              type="number"
              min={FEE_MIN}
              max={FEE_MAX}
              value={b.fee || String()}
              disabled={b.customFees}
              onChange={(e) => { form.updateBlock(b.id, { fee: Number(e.target.value) || 0 }); clearFieldError("subjects"); }}
              placeholder="Fee"
              className="w-24 h-9 px-2 border border-[#E4DDF2] rounded-lg bg-white text-[#2A1650] text-sm tabular-nums focus:outline-none focus:border-[#6D35D9] focus:ring-[3px] focus:ring-[#6D35D9]/15 disabled:opacity-50"
            />
            <span className="text-xs text-gray-400">
              /hr {b.customFees ? "" : `for ${picked.length === 1 ? "this class" : `all ${picked.length} classes`}`} ({rupee}{FEE_MIN} to {rupee}{FEE_MAX})
            </span>
          </div>
          {picked.length > 1 && (
            <label className="inline-flex items-center gap-2 text-xs text-[#6D35D9] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={b.customFees}
                onChange={(e) =>
                  form.updateBlock(b.id, {
                    customFees: e.target.checked,
                    // start every class at the common fee
                    fees: e.target.checked ? Object.fromEntries(picked.map((c) => [c, b.fees[c] || b.fee])) : b.fees,
                  })
                }
                className="accent-[#6D35D9]"
              />
              Different fee per class
            </label>
          )}
          {b.customFees && picked.length > 1 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {picked.map((c) => (
                <label key={c} className="flex items-center gap-1.5 rounded-lg border border-[#E4DDF2] bg-white px-2.5 py-1.5 text-xs">
                  <span className="flex-1 font-medium text-[#2A1650]">{form.className(c)}</span>
                  <span className="text-gray-500">{rupee}</span>
                  <input
                    type="number"
                    min={FEE_MIN}
                    max={FEE_MAX}
                    value={b.fees[c] || String()}
                    onChange={(e) => { form.updateBlock(b.id, { fees: { ...b.fees, [c]: Number(e.target.value) || 0 } }); clearFieldError("subjects"); }}
                    className="w-16 h-7 px-1.5 border border-[#E4DDF2] rounded-md text-[#2A1650] tabular-nums focus:outline-none focus:border-[#6D35D9]"
                    aria-label={`Fee for ${form.className(c)}`}
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
