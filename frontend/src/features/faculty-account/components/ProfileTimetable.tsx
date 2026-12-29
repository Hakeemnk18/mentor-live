import { useState } from "react";
import type { MyFacultyProfile, SlotChange } from "../../../api/faculty.api";
import { DAY_LONG, WEEKDAYS, type Weekday } from "../../../shared/utils/day.utils";
import { formatTimeAMPM } from "../../../shared/utils/time.utils";
import { allSubjects, subjectLabel } from "../utils/profile.data";
import ProfileCard from "./ProfileCard";

type Entry = { time: string; text: string; tone: string };

const TONES = {
  open: "bg-white border-[#E4DDF2] text-[#2A1650]",
  closed: "bg-gray-100 border-gray-200 text-gray-500",
  added: "bg-[#FFF1D6] border-[#FBE2AE] text-[#8A5A00]",
  removing: "bg-[#FFE3DF] border-[#FFCBC4] text-[#C8372D] line-through",
};

const same = (a: SlotChange, b: SlotChange) => a.variantId === b.variantId && a.day === b.day && a.time === b.time;

/** Everything on one day for one subject: live times (with bookings) plus requested ones */
const entriesFor = (profile: MyFacultyProfile, variantId: string, day: Weekday): Entry[] => {
  const pending = profile.pendingChange;
  const subjectRemoved = pending?.removedVariantIds.includes(variantId);
  const here = (s: SlotChange) => s.variantId === variantId && s.day === day;

  const live = profile.slots.filter(here).map((s) => {
    const removing = subjectRemoved || pending?.removedSlots.some((r) => same(r, s));
    const tone = removing ? TONES.removing : s.isAvailable ? TONES.open : TONES.closed;
    const state = !s.isAvailable ? "booked or blocked" : s.booked > 0 ? `${s.booked}/${s.poolLimit} booked` : "";
    return { time: s.time, text: state, tone };
  });
  const added = (pending?.addedSlots ?? []).filter(here).map((s) => ({ time: s.time, text: "waiting", tone: TONES.added }));

  return [...live, ...added].sort((a, b) => a.time.localeCompare(b.time));
};

/** Weekly class times, one subject at a time */
export default function ProfileTimetable({ profile }: { profile: MyFacultyProfile }) {
  const subjects = allSubjects(profile);
  const [picked, setPicked] = useState("");
  const activeId = subjects.some((s) => s.id === picked) ? picked : (subjects[0]?.id ?? "");
  const days = WEEKDAYS.map((day) => ({ day, entries: entriesFor(profile, activeId, day) })).filter((d) => d.entries.length > 0);

  return (
    <ProfileCard title="Class times" aside={<span className="text-xs text-gray-400">India time · 1 hour each</span>}>
      <div className="flex flex-wrap gap-2 mb-5" role="tablist" aria-label="Subject">
        {subjects.map((s) => {
          const on = s.id === activeId;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setPicked(s.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                on ? "bg-[#6D35D9] text-white border-[#6D35D9]" : "bg-white text-[#655B7E] border-[#E4DDF2] hover:border-[#CBB9F0]"
              }`}
            >
              {subjectLabel(s)}
            </button>
          );
        })}
      </div>

      {days.length === 0 ? (
        <p className="text-sm text-gray-400">No class times for this subject yet.</p>
      ) : (
        <ul className="space-y-3">
          {days.map(({ day, entries }) => (
            <li key={day} className="flex flex-col sm:flex-row gap-1.5 sm:gap-4">
              <span className="w-24 shrink-0 text-sm font-semibold text-[#2A1650] sm:pt-1">{DAY_LONG[day]}</span>
              <div className="flex flex-wrap gap-2">
                {entries.map((e) => (
                  <span key={`${e.time}-${e.tone}`} className={`px-3 py-1 rounded-full border text-xs font-semibold ${e.tone}`}>
                    {formatTimeAMPM(e.time)}
                    {e.text && <span className="ml-1 font-normal">· {e.text}</span>}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </ProfileCard>
  );
}
