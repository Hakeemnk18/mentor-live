import { useState } from "react";
import toast from "react-hot-toast";
import { updateFaculty } from "../../../api/faculty.api";
import type { FacultyData, SubjectOffering } from "../../../shared/types/faculty.types";
import type { Weekday } from "../../../shared/utils/day.utils";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import { timeStringToISOSlot } from "../../faculty-form/utils/schedule.utils";
import SubjectManager from "../../teaching/components/SubjectManager";
import type { NewSubject, TeachingSubject } from "../../teaching/types";

const COPY = {
  fee: "The new fee shows on the website as soon as you save.",
  times: "",
  add: "Current subjects do not change. New ones go live as soon as you save.",
  addButton: "Add subjects",
  remove: "It goes off the website now and its class times are deleted.",
};

const label = (s: SubjectOffering) => `${s.subject.name} · ${s.class.name} · ${s.syllabus.name}`;

/** The admin's subject list: add, change fee, remove. Changes are live at once. */
export default function AdminSubjects({ faculty, onChanged }: { faculty: FacultyData; onChanged: () => Promise<void> }) {
  const [saving, setSaving] = useState(false);
  const offering = faculty.subjectOffering.map((s) => ({ variantId: s.id, price: s.price }));

  const subjects: TeachingSubject[] = faculty.subjectOffering.map((s) => ({
    id: s.id,
    label: label(s),
    price: s.price,
    status: "live",
    slots: faculty.slots
      .filter((t) => t.variantId === s.id)
      .map((t) => ({
        variantId: s.id,
        day: t.day as Weekday,
        time: t.time,
        tone: !t.isAvailable ? "blocked" : t.pool.length > 0 ? "booked" : "open",
      })),
  }));

  const save = async (next: typeof offering, message: string, added?: NewSubject[]) => {
    // the admin update checks the whole profile
    if (!faculty.demoClass) {
      toast.error("Add a demo class link first, using Edit");
      return false;
    }
    try {
      setSaving(true);
      await updateFaculty(faculty.id, {
        name: faculty.name,
        qualifications: faculty.qualifications,
        description: faculty.description,
        demoClass: faculty.demoClass,
        isFeatured: faculty.isFeatured,
        subjects: next,
        ...(typeof faculty.image === "object" ? { image: faculty.image } : {}),
        ...(added
          ? {
              subjectSlots: added.map(({ variantId, times }) => ({
                variantId,
                times: times.map((t) => ({ day: t.day, ...timeStringToISOSlot(t.time) })),
              })),
            }
          : {}),
      });
      toast.success(message);
      await onChanged();
      return true;
    } catch (err) {
      handleApiError(err);
      return false;
    } finally {
      setSaving(false);
    }
  };

  return (
    <SubjectManager
      subjects={subjects}
      saving={saving}
      copy={COPY}
      actions={{
        add: (added) => save(
            [...offering, ...added.map(({ variantId, price }) => ({ variantId, price }))],
            added.length > 1 ? "Subjects added" : "Subject added",
            added,
          ),
        setFee: (id, price) => save(offering.map((s) => (s.variantId === id ? { ...s, price } : s)), "Fee updated"),
        remove: (id) => save(offering.filter((s) => s.variantId !== id), "Subject removed"),
      }}
    />
  );
}
