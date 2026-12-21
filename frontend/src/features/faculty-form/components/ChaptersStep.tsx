import { AdminAsyncMultiSelect, AdminButton } from "../../admin/components/ui";
import { CHAPTER_SEARCH_LIMIT, searchChapters } from "../../admin/components/chapterSearch";
import type { FacultyForm } from "../hooks/useFacultyForm";
import type { ChapterSlotState } from "../types";
import { FormSection } from "./FormParts";

/** Chapter-wise classes (optional): lets students book one chapter at a time. Admin create only. */
export default function ChaptersStep({ form }: { form: FacultyForm }) {
  const { chapterSlots, chapterWorking, errors } = form;

  return (
    <FormSection>
      {errors.chapters && <p className="text-xs text-red-500 mb-2">{errors.chapters}</p>}

      <div>
        <p className="text-sm font-medium text-gray-700">
          Chapters<span className="ml-1.5 px-1.5 py-0.5 rounded-md bg-[#F4F1FA] text-[10px] font-semibold uppercase tracking-wide text-[#6D35D9] align-middle">Optional</span>
        </p>
        <p className="text-xs text-gray-500 leading-relaxed mt-0.5">
          Lets students book this teacher for one chapter at a time. Search any chapter by name, tick as many as you
          need, then add them. Nothing here is required. You can skip this step.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 sm:items-start">
        <div className="flex-1 min-w-0">
          <AdminAsyncMultiSelect
            label="Chapters"
            placeholder="Search by chapter name, e.g. motion"
            searchPlaceholder="Type a chapter name…"
            selected={form.chapterPicks}
            onChange={(next) => { form.setChapterPicks(next); form.setChapterError(""); }}
            loadOptions={searchChapters}
            pageSize={CHAPTER_SEARCH_LIMIT}
            disabledValues={chapterSlots.map((c) => c.chapter)}
            disabledHint="Added"
            emptyText="No chapters match"
          />
        </div>
        <AdminButton
          variant="soft"
          onClick={form.handleAddChapterSlot}
          disabled={form.chapterPicks.length === 0}
          className="shrink-0"
        >
          {form.chapterPicks.length > 1 ? `+ Add ${form.chapterPicks.length} chapters` : "+ Add chapter"}
        </AdminButton>
      </div>
      {form.chapterError && <p className="text-xs text-red-500 mt-0.5">{form.chapterError}</p>}

      {/* Active chapter slots */}
      {chapterSlots.some((cs) => cs.isAvailable) && (
        <div className="mt-3">
          <p className="text-xs font-medium text-gray-500 mb-1">{form.mode === "create" ? "Added chapters" : "Active"}</p>
          <div className="flex flex-wrap gap-2">
            {chapterSlots
              .filter((cs) => cs.isAvailable)
              .map((cs) => (
                <span
                  key={cs.id ?? cs.chapter}
                  className="flex items-center gap-1 px-2 py-1 text-xs bg-green-50 border border-green-200 rounded-full text-green-700"
                >
                  {cs.label ?? cs.chapter}
                  {(!cs.pool || cs.pool.length === 0) && (
                    <button
                      type="button"
                      onClick={() => form.handleBlockChapterSlot(cs)}
                      disabled={chapterWorking}
                      title="Remove chapter"
                      className="ml-1 text-green-400 hover:text-red-500 disabled:opacity-50 leading-none"
                    >
                      {String.fromCharCode(215)}
                    </button>
                  )}
                </span>
              ))}
          </div>
        </div>
      )}

      {/* Blocked chapter slots */}
      {chapterSlots.some((cs) => !cs.isAvailable) && (
        <div className="mt-3">
          <p className="text-xs font-medium text-gray-500 mb-1">Blocked</p>
          <div className="flex flex-wrap gap-2">
            {chapterSlots
              .filter((cs) => !cs.isAvailable)
              .map((cs: ChapterSlotState) => (
                <span
                  key={cs.id ?? cs.chapter}
                  className="flex items-center gap-1 h-7 px-2.5 text-xs bg-[#FAF8FE] border border-[#E4DDF2] rounded-full text-[#8A80A3]"
                >
                  {cs.label ?? cs.chapter}
                  <button
                    type="button"
                    onClick={() => form.handleUnblockChapterSlot(cs)}
                    disabled={chapterWorking}
                    className="ml-1 text-xs text-green-600 hover:text-green-700 font-medium disabled:opacity-50"
                  >
                    Unblock
                  </button>
                </span>
              ))}
          </div>
        </div>
      )}
    </FormSection>
  );
}
