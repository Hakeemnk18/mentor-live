# Day-based class slots: plan

**Status:** ✅ implemented and tested (not yet pushed) · **Branch:** `user-redesign` · **Written:** 3 December 2026

> **Test results (3 Dec 2026)**
> - Backend end-to-end on a throwaway database: **32/32** (index sync, per-day gap rules, the
>   Fri-vs-Sat key scenario for confirm / cancel / block / unblock, separate pools per day, one student
>   booking several days, day in all admin booking lists).
> - Browser, admin: **10/10** (weekly grid, copy schedule, All/None, summary, 5 slots created, tutor
>   page grouped by day, add Sun 6 PM, Sat 5:30 rejected).
> - Browser, student (desktop + 390 px): **14/14** (day tabs Fri/Sat/Sun, per-day times, booking
>   summary "Sat · 5:00 PM", Sat pool 1 / Fri pool 0, invite link opens Sat 5 PM, no overflow).
> - Also fixed: the admin "All bookings" list never showed the slot (it read slots from the faculty
>   document; it now reads the slots collection).
> - Faculties (3) and phone verifications (95) were also deleted (backups in the same folder).

## 1. Goal

Today a tutor's class time is only a **time of day** ("5:00 PM"), with no day. Tutors applying through the
new form give **days and times**, and times can differ per day:

> Friday 5–6 PM · Saturday 10–11 AM and 5–6 PM

After this change:

- Each class slot is **one day + one time** (for example *Fri 5:00 PM*).
- Slots on different days are **independent**: booking or confirming *Fri 5–6* does **not** affect *Sat 5–6*.
- A tutor can have different times on different days.
- Students choose a **day**, then a **time**, then one-on-one or pool, exactly as they choose a time today.
- Actual sessions are still arranged **manually** by the team. The website shows availability and takes requests.

## 2. How it works today

| Part | Today |
|---|---|
| Slot | One `FacultySlot` per **tutor + subject (variant) + time**. Unique index `{facultyId, variantId, time}` |
| Time | A `Date` whose UTC hours/minutes are the class time (IST wall clock). Date part is ignored |
| Rules | Times of one subject must be **≥ 1 hour apart** and end before midnight |
| Book | Student books a slot → booking `interested`; pool bookings join the slot's `pool` (max `poolLimit`, default 5) |
| Confirm | Slot is **consumed** (`isAvailable: false`, pool emptied, `poolCycle` kept). **Cross-disable**: the tutor's other subjects at the **same time** close too. Other `interested` bookings on those slots → `expired` |
| Cancel confirmed | Slot **re-opens** and **cross-enable** re-opens the tutor's other subjects at the same time |
| Admin block/unblock | Same cross-disable / cross-enable by time |
| Chapter classes | No time while pooling; on confirm the admin picks slot(s), which are attached to the bookings and consumed |

The **only** thing that links slots to each other is **"same tutor + same time"**. That link becomes
**"same tutor + same day + same time"**, and that one change is what makes Friday independent of Saturday.

## 3. Design

### 3.1 Data

`FacultySlot` gets one new required field:

```ts
day: "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun"
```

- `time` stays exactly as it is (same storage and display conventions).
- **Unique index** changes from `{facultyId, variantId, time}` to **`{facultyId, variantId, day, time}`**.
  The old index must be **dropped**, because Mongoose does not drop old indexes on its own. If it stays,
  creating the same time on a second day fails.
- New helper index `{facultyId, day, time}` for cross-disable / cross-enable.
- One shared constant `WEEKDAYS = ["mon", …, "sun"]` (backend + frontend) for validation and Mon→Sun sorting.

Why one slot per day (and not one slot with a list of days): only separate slots can be booked,
pooled, confirmed and re-opened independently per day.

### 3.2 Rules

| Rule | New behaviour |
|---|---|
| 1-hour gap | Only between slots of the **same subject on the same day** (Fri 5:00 and Sat 5:30 are fine) |
| Duplicates | No two slots with the same subject + day + time |
| Cross-disable / enable | Only slots of the same tutor on the **same day and time** (Fri 5 PM Maths confirmed → Fri 5 PM Physics closes, **Sat 5 PM untouched**) |
| Duplicate-booking guard | Already per slot, so a student can book Fri and Sat separately. No change |
| Pools | One pool per day slot, no change in logic. A Friday pool and a Saturday pool fill separately |
| Invite links | `/join/:slotId` already points to one slot, so it now means a specific day + time |

### 3.3 Booking scope (decision D2) ✅

**Students can book multiple slots.** Each day slot is its own booking (own request, pool and
confirmation), so a student wanting Fri 5 PM and Sat 10 AM books both. The duplicate guard only stops
booking the **same** slot twice. No change to the booking model or pool logic.

### 3.4 Existing data: wiped, no migration needed ✅

All data was test data, so on **3 December 2026** it was deleted from the `mentor-live` Atlas database
(backup in `db-backups/2026-12-03-before-day-slots/`, git-ignored):

| Deleted | Count |
|---|---|
| `facultyslots` | 82 |
| `bookings` | 33 |
| `students` | 95 |
| `subjectvariants` (class + syllabus + subject combinations) | 54 |
| `chapters` | 3 |
| `faculties.subjectOffering` / `chapterSlots` | emptied for all 3 tutors (profiles kept) |

Kept: 3 tutor profiles, classes (7), subjects (8), syllabuses (4), blogs, banners, testimonials, leads.

So there is **no data to convert**. The only database step left is the **index change** (drop the old
`{facultyId, variantId, time}` unique index, create the new ones). It runs **automatically when the server
starts** (D3): a small idempotent startup step calls `FacultySlotModel.syncIndexes()`, which drops indexes
no longer in the schema and creates the new ones. Nothing has to be run by hand.

Before the new version is live, admins must recreate subject combinations (and chapters), then tutors'
subjects and the weekly times.

## 4. Changes by file

### 4.1 Backend

| # | File(s) | Change |
|---|---|---|
| B1 | `faculty-slot/infrastructure/faculty.slot.schema.ts` | `day` field (enum, required), new unique + helper indexes |
| B2 | `faculty-slot/entities`, `types/faculty.slot.type.ts`, `mapper` | `day` on `FacultySlotProps`, `FacultySlotCreationProps`, `FacultySlotAdminView`, `AvailableSlotView` |
| B3 | `core/shared` (new `weekday.ts`) | `WEEKDAYS`, `Weekday` type, `dayOrder()` for sorting |
| B4 | `faculty/dtos/create.faculty.dto.ts`, `edit.faculty.dto.ts`, `add.slot.dto.ts` | `times: [{ day, time }]`; duplicate check on day + time |
| B5 | `core/utils/validate.time.slot.ts` | 1-hour gap + end-before-midnight checks grouped **per day** |
| B6 | `faculty/use-cases/create.faculty.use-case.ts`, `edit.faculty.use-case.ts`, `faculty.add.slot.use-case.interface.ts` | Validate per day, create slots with `day` |
| B7 | `faculty/use-cases/set.faculty.slot.availability.usecase.ts` | Unblock gap check per day; cross-disable/enable with `day` |
| B8 | `faculty-slot/repository/faculty.slot.repository(.interface).ts` | `crossDisable/crossEnable(facultyId, day, time, excludeId)`; `consumeSlot`/`reOpenSlot` return `day` too; sort by day then time in `findByFacultyAndVariant`, `findAllByFaculty`, `getAvailable*`; remove unused `findDistinctTimesByFaculty` |
| B9 | `booking/use-cases/confirm.one.to.one…`, `confirm.pooling…`, `cancel.confirmed…` | Pass `day` through to cross-disable / cross-enable (logic otherwise unchanged) |
| B10 | `booking/repositories/booking.repository.ts` | Add `day` wherever slot `time` is projected (about 8 aggregation stages: admin lists, details, students, exports) |
| B11 | `booking/utils/booking.export.columns.ts` | "Slot Day" column next to "Slot Time" |
| B12 | `faculty/repository/faculty.repository.ts` | Slot projections on tutor detail / admin views include `day` |
| B13 | `notification/services/class.info.service.ts`, `templates` | `slotTimes` returns day + time; messages say "Fri 5:00 PM" |
| B14 | `share/share.service.ts` | Invite preview: "Fri · 5:00 PM" |
| B15 | `config/db.ts` (startup) | After connecting, `FacultySlotModel.syncIndexes()` once: drops the old unique index, creates the new ones (§3.4). Idempotent |

**Unchanged:** booking creation, pool join/leave, pool rounds, expire logic, chapter-slot pools, student
upsert, notifications flow.

### 4.2 Frontend: admin

| # | File(s) | Change |
|---|---|---|
| A1 | `shared/types/faculty.types.ts`, `booking.types.ts` | `day` on slot types |
| A2 | `shared/utils` (new `day.utils.ts`) | `WEEKDAYS`, labels (`Fri`, `Friday`), sorting, "Fri 5:00 PM" formatter |
| A3 | `features/admin/components/FacultyModal.tsx` (create + edit-with-new-subjects "Class times" step) | **Weekly grid**: time rows × Mon–Sun columns, ticked per subject; "copy to all days" and "copy to other subjects" helpers; gap check per day. Replaces the current time-rows × subjects list |
| A4 | `features/admin/pages/FacultyDetailPage.tsx` (Class times section) | Slots per subject **grouped by day**; add slot = time + one or more days (creates one slot per day); block/unblock per day slot; gap check per day |
| A5 | `api/faculty.api.ts` | `addFacultySlotIST` and create/edit payloads send `{ day, time }` |
| A6 | `features/admin/components/PoolBookingModal.tsx`, `OneOnOneBookingModal.tsx` | Show day; chapter confirm picker groups slots by **day + time** |
| A7 | `features/admin/pages/BookingsPage.tsx` (+ list/table cells) | Show "Fri 5:00 PM" |

### 4.3 Frontend: user side

| # | File(s) | Change |
|---|---|---|
| U1 | `features/user/pages/FacultyDetailsPage.tsx` | **Day tabs** (only days with free slots, Mon→Sun, first available pre-selected), then the time buttons for that day; pool seats as today. `/join/:slotId` pre-selects the slot's day + time |
| U2 | `features/user/components/BookingModal.tsx` | Summary shows day + time |
| U3 | `features/user/pages/JoinPoolPage.tsx`, `api/share.api.ts` | Invite page shows the day |

## 5. Rollout order

1. ~~Decisions~~ ✅ and ~~wipe test data~~ ✅ (3 Dec 2026).
2. **Backend** B1–B15 with type checks and API tests.
3. **Admin UI** A1–A7.
4. **User UI** U1–U3.
5. Full test pass (§6), then push + merge.
6. **Deploy:** the server fixes the indexes itself on start (B15) → admins recreate subject combinations,
   chapters, tutors' subjects and weekly times → spot-check a tutor page and a booking.

## 6. Test plan

**Rules**
- Create Fri 5 PM and Sat 5 PM for one subject → allowed. Fri 5:00 and Fri 5:30 → rejected (gap). Same day + time twice → rejected.
- Fri 5 PM and Sat 5:30 PM → allowed (different days).

**The key scenario**
- Maths **Fri 5 PM** confirmed → Maths Fri 5 PM closed, **Physics Fri 5 PM closed**, **Maths and Physics Sat 5 PM still open**.
- Cancel it → Fri 5 PM slots re-open; Saturday untouched throughout.
- Same with admin block/unblock.

**Pools**
- Friday and Saturday pools of the same time fill independently; pool messages name the day; "pool full" on Friday does not affect Saturday.

**Indexes**
- After server start: old `{facultyId, variantId, time}` index gone, new `{facultyId, variantId, day, time}` unique index present; restarting changes nothing.

**Screens** (phone 390 px + desktop)
- Admin: create tutor with a weekly grid, edit tutor adding a subject, tutor page add/block slots per day.
- User: day tabs → times → book one-on-one and pool; invite link opens the right day + time; booking lists, details and exports show the day.

**Regression:** chapter-class booking and confirm; one-on-one confirm/cancel; type check + lint on both apps.

## 7. Decisions ✅

| # | Question | Decision |
|---|---|---|
| **D1** | What happens to existing slots? | **Test data wiped** on 3 Dec 2026 (§3.4), so no conversion needed |
| **D2** | Booking scope | **Students can book multiple slots**, one booking per day slot (§3.3) |
| **D3** | How the database update runs | **Automatically on server start** (index sync only, idempotent) |
| **D4** | Student tutor page layout | **Day tabs, then times** |
| **D5** | Default days in the admin grid for a new tutor | **None ticked**, so admins enter exactly what the tutor gave |

## 8. Size and risk

- **About 30 files** (about 15 backend, 10 admin, 5 user). The admin weekly grid is the largest UI piece.
- **Highest risk:** cross-disable/enable (wrong query = wrong slots closed), covered by the key-scenario
  tests above. With the data wiped, the database change is only an index sync.
- Booking creation, pools, chapter pools and notifications keep their logic; they only carry and display `day`.
