import SearchableSelect from "../../../../shared/components/SearchableSelect";
import { useSubjectCatalog } from "../../hooks/useSubjectCatalog";
import { emptyPick, type Pick } from "../../utils/pick";
import FeePicker from "./FeePicker";

/** Step 1: one card per subject, with its syllabus, classes and fee */
export default function PickStep({
  picks,
  taken,
  onChange,
}: {
  picks: Pick[];
  /** variant ids the tutor already has */
  taken: Set<string>;
  onChange: (next: Pick[]) => void;
}) {
  const add = () => onChange([...picks, emptyPick(Math.max(...picks.map((p) => p.key)) + 1, picks[picks.length - 1])]);

  return (
    <div className="flex flex-col gap-3">
      {picks.map((pick, i) => (
        <PickCard
          key={pick.key}
          title={`Subject ${i + 1}`}
          value={pick}
          taken={new Set([...taken, ...picks.filter((p) => p !== pick).flatMap((p) => p.classes.map((c) => c.id))])}
          onChange={(next) => onChange(picks.map((p) => (p === pick ? next : p)))}
          onRemove={picks.length > 1 ? () => onChange(picks.filter((p) => p !== pick)) : undefined}
        />
      ))}
      <button
        type="button"
        onClick={add}
        className="h-11 rounded-xl border border-dashed border-[#CBB9F0] text-sm font-semibold text-[#6D35D9] hover:bg-[#F4F1FA] cursor-pointer"
      >
        + Add another subject
      </button>
    </div>
  );
}

function PickCard({
  title,
  value,
  taken,
  onChange,
  onRemove,
}: {
  title: string;
  value: Pick;
  /** variant ids in the subject list or in another card */
  taken: Set<string>;
  onChange: (next: Pick) => void;
  onRemove?: () => void;
}) {
  const catalog = useSubjectCatalog(value.syllabusId);
  const names = [...new Set(Object.values(catalog.byClass).flat().map((v) => v.subjectName))].sort();
  const classes = catalog.classes.flatMap((c) => {
    const variant = catalog.byClass[c._id]?.find((v) => v.subjectName === value.subjectName);
    return variant ? [{ id: variant._id, name: c.name }] : [];
  });
  const picked = new Set(value.classes.map((c) => c.id));
  const noSubjects = !!value.syllabusId && !catalog.loading && !catalog.loadingSubjects && names.length === 0;

  const toggle = (id: string) => {
    if (picked.has(id)) picked.delete(id);
    else picked.add(id);
    onChange({ ...value, classes: classes.filter((c) => picked.has(c.id)) });
  };

  return (
    <section aria-label={title} className="rounded-xl border border-[#E4DDF2] p-3 sm:p-4 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="m-0 text-sm font-semibold text-[#2A1650]">{title}</h3>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${title}`}
            className="h-8 px-3 rounded-full text-xs font-semibold text-[#C8372D] hover:bg-[#FFE3DF] cursor-pointer"
          >
            Remove
          </button>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <p className="m-0 mb-1.5 text-xs font-semibold text-gray-600">Syllabus</p>
          <SearchableSelect
            value={value.syllabusId}
            onChange={(syllabusId) =>
              onChange({
                ...value,
                syllabusId,
                syllabus: catalog.syllabuses.find((s) => s._id === syllabusId)?.name ?? "",
                subjectName: "",
                classes: [],
              })
            }
            options={catalog.syllabuses.map((s) => ({ value: s._id, label: s.name }))}
            placeholder={catalog.loading ? "Loading…" : "Choose syllabus"}
          />
        </div>
        <div>
          <p className="m-0 mb-1.5 text-xs font-semibold text-gray-600">Subject</p>
          <SearchableSelect
            value={value.subjectName}
            onChange={(subjectName) => onChange({ ...value, subjectName, classes: [] })}
            options={names.map((n) => ({ value: n, label: n }))}
            placeholder={!value.syllabusId ? "Choose syllabus first" : catalog.loadingSubjects ? "Loading subjects…" : "Choose subject"}
            disabled={!value.syllabusId || catalog.loadingSubjects}
          />
        </div>
      </div>
      {noSubjects && <p className="m-0 text-xs text-gray-500">No subjects are set up for this syllabus yet.</p>}

      {value.subjectName && (
        <div>
          <p className="m-0 mb-1.5 text-xs font-semibold text-gray-600">
            Classes <span className="font-normal text-gray-400">(choose one or more)</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {classes.map((c) => {
              const on = picked.has(c.id);
              const used = taken.has(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={on}
                  disabled={used}
                  onClick={() => toggle(c.id)}
                  className={`h-9 px-3.5 rounded-full border text-xs font-semibold ${
                    used
                      ? "bg-gray-50 border-dashed border-gray-200 text-gray-400 cursor-not-allowed"
                      : on
                        ? "bg-[#6D35D9] border-[#6D35D9] text-white cursor-pointer"
                        : "bg-white border-[#E4DDF2] text-[#655B7E] hover:border-[#6D35D9] cursor-pointer"
                  }`}
                >
                  {on ? "✓ " : ""}
                  {c.name}
                  {used && <span className="font-normal"> · already added</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {value.classes.length > 0 && <FeePicker value={value} onChange={onChange} />}
    </section>
  );
}
