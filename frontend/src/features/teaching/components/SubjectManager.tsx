import { useState } from "react";
import ConfirmModal from "../../admin/components/ConfirmModal";
import { AdminButton } from "../../admin/components/ui";
import type { ClassTime, NewSubject, TeachingSubject } from "../types";
import AddSubjectModal from "./add-subject/AddSubjectModal";
import FeeModal from "./FeeModal";
import SubjectRow from "./SubjectRow";
import TimesModal from "./TimesModal";

/** Each save returns true when it worked, so the dialog can close */
export type SubjectActions = {
  add: (added: NewSubject[]) => Promise<boolean>;
  setFee: (id: string, price: number) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
  /** tutor only: the admin edits times in the class times card */
  setTimes?: (id: string, times: ClassTime[]) => Promise<boolean>;
  undo?: (id: string) => Promise<boolean>;
};

/** The words that differ between the tutor (needs approval) and the admin (live at once) */
export type SubjectCopy = {
  fee: string;
  times: string;
  add: string;
  /** what happens after adding, in order */
  addNext?: string[];
  addButton: string;
  remove: string;
};

type Open = { kind: "add" } | { kind: "fee" | "times" | "remove"; id: string } | null;

/** The subject list with one button for one job. Used by the tutor profile and the admin page. */
export default function SubjectManager({
  subjects,
  actions,
  copy,
  saving,
}: {
  subjects: TeachingSubject[];
  actions: SubjectActions;
  copy: SubjectCopy;
  saving: boolean;
}) {
  const [open, setOpen] = useState<Open>(null);
  const subject = open && open.kind !== "add" ? subjects.find((s) => s.id === open.id) : undefined;
  const close = () => setOpen(null);
  const done = (result: Promise<boolean>) => result.then((ok) => ok && close());

  const current = subjects.filter((s) => s.status !== "new");
  const added = subjects.filter((s) => s.status === "new");
  const kept = subjects.filter((s) => s.status !== "removing").length;

  const list = (items: TeachingSubject[]) => (
    <ul className="m-0 p-0 list-none divide-y divide-[#F0EBFA] rounded-xl border border-[#EFE9FA]">
      {items.map((s) => (
        <SubjectRow
          key={s.id}
          subject={s}
          busy={saving}
          onFee={() => setOpen({ kind: "fee", id: s.id })}
          onTimes={actions.setTimes && (() => setOpen({ kind: "times", id: s.id }))}
          onRemove={() => setOpen({ kind: "remove", id: s.id })}
          onUndo={actions.undo && (() => void actions.undo?.(s.id))}
        />
      ))}
    </ul>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-xs text-gray-500">{current.length} current · class times in India time</p>
        <AdminButton size="sm" onClick={() => setOpen({ kind: "add" })} disabled={saving}>
          + Add subjects
        </AdminButton>
      </div>

      {current.length > 0 ? list(current) : <p className="m-0 text-sm text-gray-400">No subjects yet.</p>}

      {added.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="m-0 text-xs font-semibold uppercase tracking-wide text-[#8A5A00]">Waiting for admin approval</p>
          {list(added)}
        </div>
      )}

      {open?.kind === "add" && (
        <AddSubjectModal
          subjects={subjects}
          checkNote={copy.add}
          nextSteps={copy.addNext}
          saveLabel={copy.addButton}
          saving={saving}
          onSave={(data) => done(actions.add(data))}
          onClose={close}
        />
      )}
      {open?.kind === "fee" && subject && (
        <FeeModal subject={subject} note={copy.fee} saving={saving} onSave={(p) => done(actions.setFee(subject.id, p))} onClose={close} />
      )}
      {open?.kind === "times" && subject && actions.setTimes && (
        <TimesModal
          subject={subject}
          others={subjects.filter((s) => s.id !== subject.id && s.status !== "removing").flatMap((s) => s.slots.filter((t) => t.tone !== "removing"))}
          note={copy.times}
          saving={saving}
          onSave={(times) => done(actions.setTimes!(subject.id, times))}
          onClose={close}
        />
      )}
      <ConfirmModal
        open={open?.kind === "remove"}
        title="Remove this subject?"
        message={
          kept > 1
            ? `${subject?.label ?? ""}. ${copy.remove}`
            : "This is the only subject left. Add another one before removing it."
        }
        confirmLabel={kept > 1 ? "Remove" : "OK"}
        loading={saving}
        onConfirm={() => (kept > 1 && subject ? done(actions.remove(subject.id)) : close())}
        onClose={close}
      />
    </div>
  );
}
