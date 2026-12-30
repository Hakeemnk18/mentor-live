import { useState } from "react";
import SubjectPicker from "../../../../shared/components/schedule/SubjectPicker";
import WeekSlots, { type WeekSlot } from "../../../../shared/components/schedule/WeekSlots";
import type { PoolBooking } from "../../../../shared/types/booking.types";
import type { FacultyData, TimeSlot } from "../../../../shared/types/faculty.types";
import type { Weekday } from "../../../../shared/utils/day.utils";
import { AdminButton } from "../ui";
import AddSlotModal from "./AddSlotModal";
import SlotActionsModal from "./SlotActionsModal";

const toWeekSlot = (s: TimeSlot): WeekSlot => ({
  key: s.id,
  day: s.day as Weekday,
  time: s.time,
  tone: !s.isAvailable ? "blocked" : s.pool.length > 0 ? "booked" : "open",
  note: s.pool.length > 0 ? `${s.pool.length}/${s.poolLimit}` : undefined,
});

/** Weekly class times of one subject at a time, on the admin faculty page */
export default function ClassTimesCard({
  faculty,
  onChanged,
  onViewPool,
}: {
  faculty: FacultyData;
  /** reload the faculty after a change */
  onChanged: () => Promise<void>;
  onViewPool: (booking: PoolBooking) => void;
}) {
  const [picked, setPicked] = useState("");
  const [adding, setAdding] = useState(false);
  const [openSlotId, setOpenSlotId] = useState("");

  const subjects = faculty.subjectOffering.map((so) => ({
    id: so.id,
    label: `${so.subject.name} · ${so.class.name} · ${so.syllabus.name}`,
    classes: faculty.slots.filter((s) => s.variantId === so.id).length,
  }));
  const offering = faculty.subjectOffering.find((so) => so.id === picked) ?? faculty.subjectOffering[0];
  const active = subjects.find((s) => s.id === offering?.id);
  const slots = faculty.slots.filter((s) => s.variantId === offering?.id);
  const openSlot = slots.find((s) => s.id === openSlotId);

  const viewPool = (slot: TimeSlot) => {
    if (!offering) return;
    setOpenSlotId("");
    onViewPool({
      faculty: { id: faculty.id, name: faculty.name },
      mode: "slot",
      class: offering.class,
      syllabus: offering.syllabus,
      slot: { id: slot.id, day: slot.day, time: slot.time },
      totalStudents: slot.pool.length,
      hasPendingContact: false,
      createdAt: "",
    });
  };

  return (
    <section className="bg-white rounded-2xl border border-[#E4DDF2] shadow-[0_12px_32px_-22px_rgba(42,22,80,0.35)] overflow-hidden mb-6">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#EFE9FA] bg-[#FAF8FE]">
        <h2 className="text-base font-semibold text-[#2A1650]">
          Class times
          <span className="ml-2 text-xs font-normal text-gray-400">({faculty.slots.length} total)</span>
        </h2>
        {active && (
          <AdminButton size="sm" onClick={() => setAdding(true)}>
            + Add time
          </AdminButton>
        )}
      </div>

      <div className="p-4 sm:p-6 space-y-4">
        {!active ? (
          <p className="text-sm text-gray-400 text-center py-4">No subjects added yet</p>
        ) : (
          <>
            <SubjectPicker subjects={subjects} value={active.id} onChange={setPicked} />
            {slots.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">No class times added yet for this subject</p>
            ) : (
              <>
                <WeekSlots slots={slots.map(toWeekSlot)} onSelect={setOpenSlotId} />
                <p className="m-0 text-xs text-gray-400">Tap a time to block it or see who booked.</p>
              </>
            )}
          </>
        )}
      </div>

      {adding && active && (
        <AddSlotModal
          facultyId={faculty.id}
          variantId={active.id}
          subjectLabel={active.label}
          slots={slots}
          onClose={() => setAdding(false)}
          onAdded={onChanged}
        />
      )}
      {openSlot && active && (
        <SlotActionsModal
          facultyId={faculty.id}
          slot={openSlot}
          slots={slots}
          subjectLabel={active.label}
          onClose={() => setOpenSlotId("")}
          onChanged={onChanged}
          onViewPool={() => viewPool(openSlot)}
        />
      )}
    </section>
  );
}
