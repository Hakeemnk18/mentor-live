import { useEffect, useRef, useState, type ReactNode } from "react";
import toast from "react-hot-toast";
import SearchableSelect from "../../../shared/components/SearchableSelect";
import TimeInput from "../../../shared/components/TimeInput";
import { formatTimeAMPM } from "../../../shared/utils/time.utils";
import { DAY_LONG, DAY_SHORT, WEEKDAYS, dayOrder, type Weekday } from "../../../shared/utils/day.utils";
import FacultyImageField from "./FacultyImageField";
import { AdminAsyncMultiSelect, AdminButton, AdminToggle, adminInputCls } from "./ui";
import type { AsyncOption } from "./ui";
import { CHAPTER_SEARCH_LIMIT, searchChapters } from "./chapterSearch";
import { getSubjectVariants } from "../../../api/chapter.api";
import { uploadToCloudinary } from "../../../shared/utils/cloudinary";
import { setFacultyChapterSlotAvailability } from "../../../api/faculty.api";
import { handleApiError } from "../../../shared/utils/handle.api.error";

import type { ImagePayload, SubjectGroup, SubjectVariant, FacultyModalData, SubjectSlotGroup } from "../../../shared/types/faculty.types";
/* ================================================================== */
/* TYPES                                                                */
/* ================================================================== */

/**
 * One row per time of day (times are shared by all subjects and kept 1 hr apart).
 * `days[variantId]` = the days that subject is taught at this time.
 * Each ticked (subject, day, time) becomes one bookable slot.
 */
type TimeRow = {
  time: string;                       // HH:mm
  days: Record<string, Weekday[]>;    // variantId → ticked days
};

/**
 * Subjects step, as the admin sees it: ONE subject in ONE syllabus, taught in several classes.
 * e.g. { State · Mathematics · [8th, 9th, 10th] · ₹400 }.
 * The rest of the form (times, saving, summary) still works on SubjectGroup (syllabus + class →
 * subjects + fees), which is derived from these blocks — so the data sent is exactly the same.
 */
type SubjectBlock = {
  id: number;
  syllabusId: string;
  /** subject name (the variant API returns names, one per class) */
  subjectName: string;
  classIds: string[];
  /** fee per hour for every class */
  fee: number;
  /** when on, `fees` has a fee per class */
  customFees: boolean;
  fees: Record<string, number>;
  /** classId → variantId already saved on the tutor (edit mode), so they resolve before the catalog loads */
  known: Record<string, string>;
};

/** syllabusId → classId → subject variants available for that class */
type SubjectCatalog = Record<string, Record<string, SubjectVariant[]>>;

let blockCounter = 0;
const makeEmptyBlock = (from?: SubjectBlock): SubjectBlock => ({
  id: ++blockCounter,
  syllabusId: from?.syllabusId ?? "",
  subjectName: "",
  classIds: from ? [...from.classIds] : [],
  fee: from?.fee ?? 0,
  customFees: false,
  fees: {},
  known: {},
});

/** Every class's subjects for one syllabus (one request per class, in parallel) */
const fetchSyllabusCatalog = async (
  syllabusId: string,
  classList: { _id: string }[]
): Promise<Record<string, SubjectVariant[]>> => {
  const entries = await Promise.all(
    classList.map(async (c) => {
      try {
        const raw = await getSubjectVariants({ syllabusId, classId: c._id });
        return [c._id, raw.map((v) => ({ _id: v._id, subjectName: v.subjectName }))] as const;
      } catch {
        return [c._id, [] as SubjectVariant[]] as const;
      }
    })
  );
  return Object.fromEntries(entries);
};

/** The variant for one class of a block (saved one first, else from the catalog) */
const blockVariantId = (b: SubjectBlock, classId: string, catalog: SubjectCatalog): string | undefined =>
  b.known[classId] ?? catalog[b.syllabusId]?.[classId]?.find((v) => v.subjectName === b.subjectName)?._id;

/** Fee for one class of a block */
const blockFee = (b: SubjectBlock, classId: string) => (b.customFees ? b.fees[classId] ?? b.fee : b.fee);

/** All (variant, day) pairs ticked in a row */
const rowDays = (row: TimeRow, variantId: string): Weekday[] => row.days[variantId] ?? [];

const hhmmToMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

/** "Every day", "Mon – Fri", "Sat – Sun", "Fri – Sun", or "Mon, Wed, Fri" */
const describeDays = (days: Weekday[]): string => {
  const sorted = [...days].sort((a, b) => dayOrder(a) - dayOrder(b));
  if (sorted.length === WEEKDAYS.length) return "Every day";
  if (sorted.length >= 5) {
    const off = WEEKDAYS.filter((d) => !sorted.includes(d)).map((d) => DAY_SHORT[d]);
    const workweek = sorted.join(",") === "mon,tue,wed,thu,fri";
    if (!workweek) return `Every day except ${off.join(" & ")}`;
  }
  const idx = sorted.map((d) => dayOrder(d));
  const consecutive = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
  if (consecutive && sorted.length >= 2) return `${DAY_SHORT[sorted[0]]} – ${DAY_SHORT[sorted[sorted.length - 1]]}`;
  return sorted.map((d) => DAY_SHORT[d]).join(", ");
};

/** "3:00 PM – 7:00 PM" for 3+ back-to-back hourly classes, else "6:30 AM, 7:30 AM, 3:30 PM" */
const describeTimes = (times: string[]): string => {
  const mins = times.map(hhmmToMinutes).sort((a, b) => a - b);
  const hourly = mins.length >= 3 && mins.every((m, i) => i === 0 || m - mins[i - 1] === 60);
  if (hourly) {
    const end = mins[mins.length - 1] + 60;
    const endHHMM = `${String(Math.floor(end / 60) % 24).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
    return `${formatTimeAMPM(times.find((t) => hhmmToMinutes(t) === mins[0])!)} – ${formatTimeAMPM(endHHMM)}`;
  }
  return mins
    .map((m) => formatTimeAMPM(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`))
    .join(", ");
};

/**
 * Plain-English lines for one weekly schedule, grouping times that share the same days:
 *   ["Every day · 3:00 PM – 7:00 PM", "Sat – Sun · 10:00 AM"]
 */
const describeSchedule = (rows: { time: string; days: Weekday[] }[]): string[] => {
  const byDays = new Map<string, { days: Weekday[]; times: string[] }>();
  for (const r of rows) {
    if (r.days.length === 0) continue;
    const key = [...r.days].sort((a, b) => dayOrder(a) - dayOrder(b)).join(",");
    if (!byDays.has(key)) byDays.set(key, { days: r.days, times: [] });
    byDays.get(key)!.times.push(r.time);
  }
  return [...byDays.values()].map((g) => {
    const n = g.times.length;
    const perDay = n >= 3 && describeTimes(g.times).includes("–") ? ` (${n} classes a day)` : "";
    return `${describeDays(g.days)} · ${describeTimes(g.times)}${perDay}`;
  });
};

/** The class-times grid starts empty: the admin adds exactly the tutor's times (one or a range). */
const DEFAULT_SLOT_TIMES: string[] = [];

/** Key in TimeRow.days used when every subject shares one schedule */
const ALL_SUBJECTS = "__all__";

/** Both modes are step-by-step. Edit skips class times & chapters (managed on the detail page). */
type StepKey = "profile" | "photo" | "subjects" | "times" | "chapters" | "summary";

/** fields = which validate() error keys belong to the step (same keys, same rules) */
const STEP_META: Record<StepKey, { title: string; hint: string; fields: string[] }> = {
  profile: { title: "Profile", hint: "Who is this teacher?", fields: ["name", "qualifications", "description", "demoClass"] },
  photo: { title: "Photo", hint: "Shown on their card and profile page", fields: ["image"] },
  subjects: { title: "Subjects & fees", hint: "What they teach and the fee per hour", fields: ["subjects"] },
  times: { title: "Class times", hint: "Times students can book them", fields: ["slots"] },
  chapters: { title: "Chapter classes", hint: "Optional — book a single chapter", fields: [] },
  summary: { title: "Summary", hint: "Check everything before saving", fields: [] },
};

const CREATE_FLOW: StepKey[] = ["profile", "photo", "subjects", "times", "chapters", "summary"];
const EDIT_FLOW: StepKey[] = ["profile", "photo", "subjects", "summary"];
/** Edit flow when new subjects were added — they need class times before saving. */
const EDIT_FLOW_WITH_TIMES: StepKey[] = ["profile", "photo", "subjects", "times", "summary"];

type ChapterSlotState = {
  id?: string;
  chapter: string;
  label?: string;
  isAvailable: boolean;
  pool?: unknown[];
};

export type FacultySubmitPayload = {
  name: string;
  qualifications: string[];
  description: string;
  demoClass: string;
  isFeatured?: boolean;
  subjects: { variantId: string; price: number }[];
  image?: ImagePayload;
  /** Per-variant slot groups — replaces the old flat slots[] */
  subjectSlots?: SubjectSlotGroup[];
  chapterSlots?: { chapter: string }[];
};

type Props = {
  open: boolean;
  mode: "create" | "edit";
  initialData?: FacultyModalData;
  /** Needed in edit mode so slot add/remove can call the API directly */
  facultyId?: string;
  syllabuses: { _id: string; name: string }[];
  classes: { _id: string; name: string }[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: FacultySubmitPayload) => Promise<void>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const timeStringToISOSlot = (time: string): { time: string } => {
  const [h, m] = time.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  const localIsoDate = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return { time: localIsoDate.toISOString() };
};
/* ================================================================== */
/* COMPONENT                                                            */
/* ================================================================== */

export default function FacultyModal({
  open,
  mode,
  initialData,
  facultyId,
  syllabuses,
  classes,
  saving,
  onClose,
  onSubmit,
}: Props) {
  /* ---------- Basic fields ---------- */
  const [name, setName] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [description, setDescription] = useState("");
  const [demoClass, setDemoClass] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);

  /* ---------- Image ---------- */
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePayload, setImagePayload] = useState<ImagePayload | null>(null);
  const [uploading, setUploading] = useState(false);

  /* ---------- Subjects (screen: one block per syllabus + subject, with its classes) ---------- */
  const [blocks, setBlocks] = useState<SubjectBlock[]>([]);
  /** syllabusId → classId → subjects that exist for that class (loaded when a syllabus is picked) */
  const [catalog, setCatalog] = useState<SubjectCatalog>({});
  const catalogLoading = useRef(new Set<string>());


  /* ---------- Time rows (CREATE mode only) ---------- */
  const [timeRows, setTimeRows] = useState<TimeRow[]>(
    DEFAULT_SLOT_TIMES.map((t) => ({ time: t, days: {} }))
  );
  const [newRowTime, setNewRowTime] = useState("");
  const [newRowTimeKey, setNewRowTimeKey] = useState(0);
  /** Subject whose weekly grid is shown in the class-times step ("different times" mode) */
  const [scheduleVariantId, setScheduleVariantId] = useState("");
  /** One shared schedule for every subject (default), or a grid per subject */
  const [sameSchedule, setSameSchedule] = useState(true);
  /** "Add a time range" inputs (HH:mm) */
  const [rangeFrom, setRangeFrom] = useState("");
  const [rangeTo, setRangeTo] = useState("");
  const [rangeKey, setRangeKey] = useState(0);

  /* ---------- Chapter slots ---------- */
  const [chapterSlots, setChapterSlots] = useState<ChapterSlotState[]>([]);
  const [chapterPicks, setChapterPicks] = useState<AsyncOption[]>([]);
  const [chapterWorking, setChapterWorking] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [slotError, setSlotError] = useState("");
  const [step, setStep] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [chapterError, setChapterError] = useState("");

  /* ================================================================ */
  /* INIT on open                                                       */
  /* ================================================================ */

  useEffect(() => {
    if (!open) return;

    if (mode === "create" || !initialData) {
      setName("");
      setQualifications("");
      setDescription("");
      setDemoClass("");
      setImageUrl(null);
      setImageFile(null);
      setImagePayload(null);
      setBlocks([makeEmptyBlock()]);
      setTimeRows(DEFAULT_SLOT_TIMES.map((t) => ({ time: t, days: {} })));
      setSameSchedule(true);
      setRangeFrom("");
      setRangeTo("");
      setNewRowTime("");
      setChapterSlots([]);
      setChapterPicks([]);
      setChapterError("");
      setErrors({});
      setStep(0);
      return;
    }

    // ---- Edit mode (async so we can fetch variants in parallel) ----
    const init = async () => {
      setStep(0);
      setName(initialData.name ?? "");
      setQualifications((initialData.qualifications ?? []).join(", "));
      setDescription(initialData.description ?? "");
      setDemoClass(initialData.demoClass ?? "");
      setIsFeatured(initialData.isFeatured ?? false);

      const initImageUrl = typeof initialData.image === "object" && initialData.image !== null 
        ? initialData.image.url 
        : (initialData.image as string);
        
      setImageUrl(initImageUrl ?? null);
      setImageFile(null);
      setImagePayload(
        initialData.image 
          ? (typeof initialData.image === "object" ? initialData.image : { url: initialData.image as string, publicId: "" }) 
          : null
      );


      // Chapter slots " load ALL, preserving isAvailable state
      setChapterSlots(
        (initialData.chapterSlots ?? []).map((cs) => ({
          id: cs.id,
          chapter:
            typeof cs.chapter === "string" ? cs.chapter : cs.chapter.id,
          label:
            typeof cs.chapter === "object" ? cs.chapter.name : undefined,
          pool: cs.pool ?? [],
          isAvailable: cs.isAvailable !== false,
        }))
      );

      setChapterPicks([]);
      setChapterError("");
      setErrors({});
      setTimeRows(DEFAULT_SLOT_TIMES.map((t) => ({ time: t, days: {} })));
      setSameSchedule(true);
      setRangeFrom("");
      setRangeTo("");
      setNewRowTime("");

      // Subjects: one block per syllabus + subject, with the classes the tutor teaches it in
      const offerings = initialData.subjectOffering ?? [];
      if (offerings.length === 0) {
        setBlocks([makeEmptyBlock()]);
        return;
      }
      const byKey = new Map<string, SubjectBlock>();
      offerings.forEach((o) => {
        const key = `${o.syllabus.id}__${o.subject.name}`;
        if (!byKey.has(key)) {
          byKey.set(key, { ...makeEmptyBlock(), syllabusId: o.syllabus.id, subjectName: o.subject.name });
        }
        const b = byKey.get(key)!;
        b.classIds.push(o.class.id);
        // o.id IS the SubjectVariant's _id (backend maps so._id → o.id)
        b.known[o.class.id] = o.id;
        b.fees[o.class.id] = o.price ?? 0;
      });
      const loaded = [...byKey.values()].map((b) => {
        const prices = b.classIds.map((c) => b.fees[c] ?? 0);
        const same = prices.every((p) => p === prices[0]);
        return { ...b, fee: prices[0] ?? 0, customFees: !same };
      });
      setBlocks(loaded); // their syllabus catalogs load in the effect below
    };

    init();
  }, [open, mode, initialData]);

  /* Load the subject catalog (which subjects exist for each class) for every syllabus in use —
     once per syllabus, and only when the class list is available. */
  useEffect(() => {
    if (!open || classes.length === 0) return;
    const missing = [...new Set(blocks.map((b) => b.syllabusId))].filter(
      (sid) => sid && !catalog[sid] && !catalogLoading.current.has(sid)
    );
    missing.forEach(async (sid) => {
      catalogLoading.current.add(sid);
      try {
        const data = await fetchSyllabusCatalog(sid, classes);
        setCatalog((prev) => ({ ...prev, [sid]: data }));
      } catch (err) {
        handleApiError(err);
      } finally {
        catalogLoading.current.delete(sid);
      }
    });
  }, [open, classes, blocks, catalog]);

  if (!open) return null;

  /* ================================================================ */
  /* Subject blocks (screen) → subject groups (data)                   */
  /* ================================================================ */

  /**
   * The data the rest of the form saves and shows: syllabus + class → subjects + fee.
   * Built from the blocks, so the payload is identical to before.
   */
  const subjectGroups: SubjectGroup[] = (() => {
    const map = new Map<string, SubjectGroup>();
    let gid = 0;
    for (const b of blocks) {
      if (!b.syllabusId || !b.subjectName) continue;
      for (const classId of b.classIds) {
        const vid = blockVariantId(b, classId, catalog);
        if (!vid) continue;
        const key = `${b.syllabusId}__${classId}`;
        if (!map.has(key)) {
          map.set(key, {
            id: ++gid,
            syllabusId: b.syllabusId,
            classId,
            variants: catalog[b.syllabusId]?.[classId] ?? [],
            selected: [],
            selectedVariants: [],
            prices: {},
            slotTimes: {},
          });
        }
        const g = map.get(key)!;
        if (g.selected.includes(vid)) continue; // same subject + class twice: keep the first
        g.selected.push(vid);
        g.selectedVariants.push({ _id: vid, subjectName: b.subjectName });
        g.prices[vid] = blockFee(b, classId);
      }
    }
    return [...map.values()];
  })();

  const updateBlock = (id: number, patch: Partial<SubjectBlock>) =>
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  /** "+ Add another subject": same syllabus, classes and fee as the block above */
  const addBlock = () =>
    setBlocks((prev) => {
      const last = prev[prev.length - 1];
      return [...prev, makeEmptyBlock(last && last.syllabusId ? last : undefined)];
    });

  const removeBlock = (id: number) => setBlocks((prev) => prev.filter((b) => b.id !== id));

  const setBlockSyllabus = (id: number, syllabusId: string) => {
    updateBlock(id, { syllabusId, subjectName: "", classIds: [], known: {}, fees: {}, customFees: false });
  };

  /** Subject change keeps the classes that also exist for the new subject */
  const setBlockSubject = (id: number, subjectName: string) =>
    setBlocks((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        const cat = catalog[b.syllabusId] ?? {};
        const classIds = b.classIds.filter((c) => cat[c]?.some((v) => v.subjectName === subjectName));
        return { ...b, subjectName, classIds, known: {} };
      })
    );

  const toggleBlockClass = (id: number, classId: string) =>
    setBlocks((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        const on = b.classIds.includes(classId);
        const order = (c: string) => classes.findIndex((x) => x._id === c);
        const classIds = on ? b.classIds.filter((c) => c !== classId) : [...b.classIds, classId].sort((x, y) => order(x) - order(y));
        return { ...b, classIds };
      })
    );

  /** Subjects offered in a syllabus (any class), A → Z */
  const subjectsForSyllabus = (syllabusId: string): string[] =>
    [...new Set(Object.values(catalog[syllabusId] ?? {}).flat().map((v) => v.subjectName))].sort((a, b) => a.localeCompare(b));

  /** Is this subject set up for this class (or already saved on the tutor)? */
  const classAvailable = (b: SubjectBlock, classId: string) =>
    !!blockVariantId(b, classId, catalog);

  /** Same syllabus + subject + class picked in more than one block */
  const duplicateClasses = (b: SubjectBlock): string[] =>
    b.classIds.filter((c) =>
      blocks.some((o) => o.id !== b.id && o.syllabusId === b.syllabusId && o.subjectName === b.subjectName && o.classIds.includes(c) && blocks.indexOf(o) < blocks.indexOf(b))
    );

  const syllabusName = (id: string) => syllabuses.find((s) => s._id === id)?.name ?? "";
  const className = (id: string) => classes.find((c) => c._id === id)?.name ?? "";


  /* ================================================================ */
  /* TIME SLOT helpers                                                  */
  /* ================================================================ */

  const toMinutes = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };

  /* ================================================================ */
  /* CREATE-MODE time row handlers                                     */
  /* ================================================================ */

  const handleAddTimeRow = () => {
    if (!newRowTime) { setSlotError("Pick a time first"); return; }
    if (timeRows.some((r) => r.time === newRowTime)) {
      setSlotError("This time is already in the list"); return;
    }
    const mins = toMinutes(newRowTime);
    const overlap = timeRows.find((r) => Math.abs(toMinutes(r.time) - mins) < 60);
    if (overlap) {
      setSlotError(`Overlaps with ${formatTimeAMPM(overlap.time)} — slots must be 1 hr apart`);
      return;
    }
    setSlotError("");
    setTimeRows((prev) =>
      [...prev, { time: newRowTime, days: {} }].sort(
        (a, b) => toMinutes(a.time) - toMinutes(b.time)
      )
    );
    setNewRowTime("");
    setNewRowTimeKey((k) => k + 1);
  };

  const handleRemoveTimeRow = (time: string) => {
    setTimeRows((prev) => prev.filter((r) => r.time !== time));
  };

  const sortDays = (days: Weekday[]) => [...new Set(days)].sort((a, b) => dayOrder(a) - dayOrder(b));

  /** Tick / untick one day at one time for one subject */
  const handleToggleDay = (time: string, variantId: string, day: Weekday) => {
    setTimeRows((prev) =>
      prev.map((r) => {
        if (r.time !== time) return r;
        const current = rowDays(r, variantId);
        const next = current.includes(day) ? current.filter((d) => d !== day) : sortDays([...current, day]);
        return { ...r, days: { ...r.days, [variantId]: next } };
      })
    );
  };

  /** Whole row for one subject: all 7 days on, or all off when already full */
  const handleToggleRowAllDays = (time: string, variantId: string) => {
    setTimeRows((prev) =>
      prev.map((r) => {
        if (r.time !== time) return r;
        const full = rowDays(r, variantId).length === WEEKDAYS.length;
        return { ...r, days: { ...r.days, [variantId]: full ? [] : [...WEEKDAYS] } };
      })
    );
  };

  /** Copy one subject's weekly schedule to the given subjects */
  const handleCopySchedule = (fromVariantId: string, toVariantIds: string[]) => {
    setTimeRows((prev) =>
      prev.map((r) => {
        const days = { ...r.days };
        for (const v of toVariantIds) days[v] = [...rowDays(r, fromVariantId)];
        return { ...r, days };
      })
    );
  };

  /** Where a subject's ticks live: the shared schedule, or its own */
  const scheduleKey = (variantId: string) => (sameSchedule ? ALL_SUBJECTS : variantId);

  /** Number of slots (day × time) ticked for one subject */
  const slotCount = (variantId: string) =>
    timeRows.reduce((n, r) => n + rowDays(r, scheduleKey(variantId)).length, 0);

  /** Quick fill: set the same days on every time row (every day, Mon–Fri, Sat–Sun, clear) */
  const handleFillAllRows = (key: string, days: Weekday[]) => {
    setTimeRows((prev) => prev.map((r) => ({ ...r, days: { ...r.days, [key]: sortDays(days) } })));
  };

  /** Day header click: tick that day on every time row, or untick it when every row has it */
  const handleToggleColumn = (key: string, day: Weekday) => {
    setTimeRows((prev) => {
      const allOn = prev.length > 0 && prev.every((r) => rowDays(r, key).includes(day));
      return prev.map((r) => {
        const cur = rowDays(r, key);
        const next = allOn ? cur.filter((d) => d !== day) : sortDays([...cur, day]);
        return { ...r, days: { ...r.days, [key]: next } };
      });
    });
  };

  /** Hourly class times from "from" up to the last class that ends by "to" (11 AM–6 PM → 11, 12, …, 5 PM) */
  const handleAddRange = () => {
    if (!rangeFrom || !rangeTo) { setSlotError("Pick both a start and an end time"); return; }
    const start = toMinutes(rangeFrom);
    const end = toMinutes(rangeTo);
    if (end - start < 60) { setSlotError("The end time must be at least 1 hour after the start"); return; }
    const toHHMM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

    const rows = [...timeRows];
    let added = 0;
    let skipped = 0;
    for (let m = start; m + 60 <= end; m += 60) {
      if (rows.some((r) => Math.abs(toMinutes(r.time) - m) < 60)) { skipped++; continue; }
      rows.push({ time: toHHMM(m), days: {} });
      added++;
    }
    if (added === 0) { setSlotError("These times are already in the list"); return; }
    setTimeRows(rows.sort((a, b) => toMinutes(a.time) - toMinutes(b.time)));
    setSlotError("");
    setRangeFrom("");
    setRangeTo("");
    setRangeKey((k) => k + 1);
    toast.success(`Added ${added} time${added === 1 ? "" : "s"}${skipped ? ` (${skipped} already in the list)` : ""}`);
  };

  /** Switch between one shared schedule and a schedule per subject (nothing is lost either way) */
  const handleSetSameSchedule = (same: boolean, variantIds: string[], activeId: string) => {
    if (same === sameSchedule) return;
    if (!same) {
      // shared → per subject: every subject starts with the shared times
      setTimeRows((prev) =>
        prev.map((r) => {
          const days = { ...r.days };
          for (const v of variantIds) days[v] = [...rowDays(r, ALL_SUBJECTS)];
          return { ...r, days };
        })
      );
      setSameSchedule(false);
      return;
    }
    // per subject → shared: everyone gets the open subject's times (ask first if they differ)
    const sig = (v: string) => timeRows.map((r) => rowDays(r, v).join(",")).join("|");
    const differ = variantIds.some((v) => sig(v) !== sig(activeId));
    if (
      differ &&
      !window.confirm(`Subjects have different times. Use the times of "${variantLabel.get(activeId) ?? "this subject"}" for every subject?`)
    ) return;
    setTimeRows((prev) => prev.map((r) => ({ ...r, days: { ...r.days, [ALL_SUBJECTS]: [...rowDays(r, activeId)] } })));
    setSameSchedule(true);
  };

  /** subjectSlots payload: one { day, time } per ticked cell, only for the given subjects */
  const buildSubjectSlots = (variantIds: Set<string>): SubjectSlotGroup[] => {
    const byVariant = new Map<string, { day: string; time: string }[]>();
    for (const row of timeRows) {
      for (const vid of variantIds) {
        for (const day of rowDays(row, scheduleKey(vid))) {
          if (!byVariant.has(vid)) byVariant.set(vid, []);
          byVariant.get(vid)!.push({ day, ...timeStringToISOSlot(row.time) });
        }
      }
    }
    return Array.from(byVariant.entries()).map(([variantId, times]) => ({ variantId, times }));
  };

  /* ================================================================ */
  /* CHAPTER SLOT helpers                                               */
  /* ================================================================ */

  const handleAddChapterSlot = () => {
    const fresh = chapterPicks.filter((p) => !chapterSlots.some((c) => c.chapter === p.value));
    if (fresh.length === 0) {
      setChapterError(chapterPicks.length ? "These chapters are already added" : "Pick at least one chapter");
      return;
    }
    setChapterError("");
    setChapterSlots((prev) => [...prev, ...fresh.map((p) => ({ chapter: p.value, label: p.label, isAvailable: true }))]);
    setChapterPicks([]);
  };

  // Block a chapter slot
  const handleBlockChapterSlot = async (cs: ChapterSlotState) => {
    if (mode === "edit" && facultyId && cs.chapter) {
      try {
        setChapterWorking(true);
        await setFacultyChapterSlotAvailability(facultyId, cs.chapter, false);
        setChapterSlots((prev) =>
          prev.map((c) => (c.chapter === cs.chapter ? { ...c, isAvailable: false } : c))
        );
        toast.success("Chapter slot blocked");
      } catch (err) {
        handleApiError(err);
      } finally {
        setChapterWorking(false);
      }
    } else {
      setChapterSlots((prev) => prev.filter((c) => c.chapter !== cs.chapter));
    }
  };

  // Unblock a chapter slot
  const handleUnblockChapterSlot = async (cs: ChapterSlotState) => {
    if (!facultyId || !cs.chapter) return;
    try {
      setChapterWorking(true);
      await setFacultyChapterSlotAvailability(facultyId, cs.chapter, true);
      setChapterSlots((prev) =>
        prev.map((c) => (c.chapter === cs.chapter ? { ...c, isAvailable: true } : c))
      );
      toast.success("Chapter slot unblocked");
    } catch (err) {
      handleApiError(err);
    } finally {
      setChapterWorking(false);
    }
  };

  /* ================================================================ */
  /* VALIDATION                                                         */
  /* ================================================================ */

  /** Edit mode: subjects added in this edit (not on the saved faculty). They need class times. */
  function getNewVariantIds(): Set<string> {
    if (mode !== "edit") return new Set();
    const saved = new Set((initialData?.subjectOffering ?? []).map((o) => o.id));
    return new Set(subjectGroups.flatMap((g) => g.selected).filter((v) => !saved.has(v)));
  }

  /* "Mathematics · Class 10 · CBSE" for each selected subject (errors, grid tabs, summary) */
  const variantLabel = new Map(
    subjectGroups.flatMap((g) => {
      const syllabusName = syllabuses.find((x) => x._id === g.syllabusId)?.name ?? "";
      const className = classes.find((c) => c._id === g.classId)?.name ?? "";
      return g.selectedVariants.map((v) => [v._id, [v.subjectName, className, syllabusName].filter(Boolean).join(" · ")] as const);
    })
  );

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) {
      e.name = "Name is required";
    } else if (name.trim().length < 2) {
      e.name = "Name must be at least 2 characters";
    } else if (name.trim().length > 100) {
      e.name = "Name must be under 100 characters";
    }
    if (!qualifications.trim()) {
      e.qualifications = "At least one qualification required";
    } else if (qualifications.trim().length > 300) {
      e.qualifications = "Qualifications must be under 300 characters";
    }
    if (!description.trim() || description.trim().length < 10) {
      e.description = "Description must be at least 10 characters";
    } else if (description.trim().length > 500) {
      e.description = "Description must be under 500 characters";
    }
    if (!demoClass.trim()) {
      e.demoClass = "Demo class video link is required";
    } else {
      try { new URL(demoClass.trim()); } catch {
        e.demoClass = "Must be a valid URL (starting with https://)";
      }
    }
    if (mode === "create" && !imageFile && !imagePayload)
      e.image = "Image is required";
    const allSelected = subjectGroups.flatMap((g) => g.selected);
    // a block that was started but not finished would silently be left out — ask to finish or remove it
    const unfinished = blocks.findIndex(
      (b) => (b.syllabusId || b.subjectName || b.classIds.length > 0) && (!b.syllabusId || !b.subjectName || b.classIds.length === 0)
    );
    if (unfinished !== -1 && (blocks.length > 1 || allSelected.length > 0)) {
      e.subjects = `Finish Subject ${unfinished + 1} (syllabus, subject and at least one class) or remove it`;
    } else if (allSelected.length === 0) {
      e.subjects = "Add at least one subject";
    } else {
      const missingPrice = subjectGroups.some((g) =>
        g.selected.some((id) => !g.prices[id] || g.prices[id] <= 0)
      );
      if (missingPrice) e.subjects = "Enter a fee per hour for every subject";
    }
    const newVariants = getNewVariantIds();
    if (mode === "create" || newVariants.size > 0) {
      const allVariants = mode === "create" ? subjectGroups.flatMap((g) => g.selected) : [...newVariants];
      if (timeRows.length === 0) {
        e.slots = "Add at least one class time";
      } else if (allVariants.length > 0) {
        // Every selected subject needs at least one ticked day + time
        const missing = allVariants.filter((v) => slotCount(v) === 0);
        if (missing.length > 0) {
          e.slots = `Tick at least one day and time for every subject (missing: ${missing.map((v) => variantLabel.get(v) ?? "a subject").join(", ")})`;
        }
      }
    }
    // if (mode === "create" && chapterSlots.length === 0)
    //   e.chapters = "Add at least one chapter";
    return e;
  };

  const clearFieldError = (field: string) =>
    setErrors((prev) => { const next = { ...prev }; delete next[field]; return next; });

  /* ================================================================ */
  /* SUBMIT                                                             */
  /* ================================================================ */

  const handleSubmit = async () => {
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      toast.error("Please check highlighted fields");
      const first = flow.findIndex((k) => STEP_META[k].fields.some((f) => errs[f]));
      if (first >= 0) goToStep(first);
      return;
    }

    try {
      let finalImage = imagePayload;
      if (imageFile) {
        setUploading(true);
        finalImage = await uploadToCloudinary({
          file: imageFile,
          uploadPreset: "faculties",
          cloudName: import.meta.env.VITE_CLOUDINARY_NAME,
        });
        setUploading(false);
      }

      const payload: FacultySubmitPayload = {
        name: name.trim(),
        qualifications: qualifications
          .split(",")
          .map((q) => q.trim())
          .filter(Boolean),
        description: description.trim(),
        demoClass: demoClass.trim(),
        isFeatured,
        subjects: subjectGroups.flatMap((g) =>
          g.selected.map((variantId) => ({
            variantId,
            price: g.prices[variantId] ?? 0,
          }))
        ),
      };

      // Only include image when the user actually picked a new file.
      if (finalImage && (imageFile || mode === "edit")) {
        payload.image = finalImage;
      }

      // Slots/chapters only bundled in CREATE — edit handles them via immediate APIs
      if (mode === "create") {
        /*
         * timeRows → subjectSlots[]: one { day, time } per ticked cell, e.g.
         *   [{ variantId:"maths", times:[{ day:"fri", time:ISO }, { day:"sat", time:ISO }] }]
         */
        payload.subjectSlots = buildSubjectSlots(new Set(subjectGroups.flatMap((g) => g.selected)));
        payload.chapterSlots = chapterSlots.map((c) => ({ chapter: c.chapter }));
      } else {
        const newVariants = getNewVariantIds();
        if (newVariants.size > 0) {
          payload.subjectSlots = buildSubjectSlots(newVariants);
        }
      }

      await onSubmit(payload);
    } catch {
      setUploading(false);
    }
  };

  const isLoading = saving || uploading || chapterWorking;

  /* ---------- Wizard (create mode) ---------- */
  const newVariantIdsNow = getNewVariantIds();
  const flow = mode === "create" ? CREATE_FLOW : newVariantIdsNow.size > 0 ? EDIT_FLOW_WITH_TIMES : EDIT_FLOW;
  const lastStep = flow.length - 1;
  const stepKey = flow[Math.min(step, lastStep)];
  const show = (k: StepKey) => stepKey === k;
  const stepNo = (k: StepKey) => flow.indexOf(k);

  function goToStep(i: number) {
    setStep(i);
    bodyRef.current?.scrollTo({ top: 0 });
  }

  /** Next: run the existing validation, but only block on this step's fields. */
  const goNext = () => {
    const errs = validate();
    const stepErrs = Object.fromEntries(
      Object.entries(errs).filter(([k]) => STEP_META[flow[step]].fields.includes(k))
    );
    if (Object.keys(stepErrs).length > 0) {
      setErrors((prev) => ({ ...prev, ...stepErrs }));
      toast.error("Please fix the highlighted fields");
      return;
    }
    goToStep(Math.min(step + 1, lastStep));
  };

  /** Stepper click: going back is free; going forward only if every step before the target is valid. */
  const goToStepChecked = (target: number) => {
    if (target <= step) {
      goToStep(target);
      return;
    }
    const errs = validate();
    for (let i = step; i < target; i++) {
      const stepErrs = Object.fromEntries(Object.entries(errs).filter(([k]) => STEP_META[flow[i]].fields.includes(k)));
      if (Object.keys(stepErrs).length > 0) {
        setErrors((prev) => ({ ...prev, ...stepErrs }));
        if (i !== step) goToStep(i);
        toast.error(`Please complete “${STEP_META[flow[i]].title}” first`);
        return;
      }
    }
    goToStep(target);
  };

  /* edit summary: what differs from the saved faculty */
  const qualList = qualifications.split(",").map((q) => q.trim()).filter(Boolean);
  const profileChanged =
    mode === "edit" &&
    !!initialData &&
    (name.trim() !== (initialData.name ?? "") ||
      qualList.join("|") !== (initialData.qualifications ?? []).join("|") ||
      description.trim() !== (initialData.description ?? "") ||
      demoClass.trim() !== (initialData.demoClass ?? "") ||
      isFeatured !== (initialData.isFeatured ?? false));
  const photoChanged = mode === "edit" && !!imageFile;
  const subjectsChanged =
    mode === "edit" &&
    (initialData?.subjectOffering ?? []).map((o) => `${o.id}:${o.price ?? 0}`).sort().join("|") !==
      subjectGroups.flatMap((g) => g.selected.map((id) => `${id}:${g.prices[id] ?? 0}`)).sort().join("|");


  /* ================================================================ */
  /* RENDER                                                             */
  /* ================================================================ */

  return (
    <>
      <div className="fixed inset-0 z-[1000] flex items-center justify-center">
        <div
          className="absolute inset-0 bg-black/40"
          onClick={!isLoading ? onClose : undefined}
        />

        <div className={`relative w-full max-w-2xl mx-3 sm:mx-4 bg-white rounded-2xl shadow-xl flex flex-col max-h-[92dvh]`}>
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-[#EFE9FA] px-4 sm:px-6 py-4">
            <h2 className="text-base font-semibold text-[#2A1650]">
              {mode === "create" ? "Add a new faculty" : "Edit faculty"}
            </h2>
            <button
              type="button"
              onClick={!isLoading ? onClose : undefined}
              aria-label="Close"
              className="w-9 h-9 -mr-2 rounded-full flex items-center justify-center text-gray-400 hover:text-[#6D35D9] hover:bg-[#F4F1FA] cursor-pointer"
            >
              <svg className="w-5 h-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </div>

          {/* Stepper */}
          <WizardStepper steps={flow.map((k) => STEP_META[k])} step={step} onGo={goToStepChecked} />

          {/* Body */}
          <div ref={bodyRef} className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-6">

            {/* â"€â"€ Basic Info â"€â"€ */}
            {show("profile") && (
            <Section hideTitle title="Teacher profile">
              <p className="text-xs text-gray-500">
                Fields marked <span className="text-[#FF6B5E] ml-0.5">*</span> are required.
              </p>
              <Field label="Full name" required error={errors.name}>
                <input
                  value={name}
                  onChange={(e) => { setName(e.target.value); clearFieldError("name"); }}
                  maxLength={100}
                  placeholder="e.g. Neha Thomas"
                  className={inp(!!errors.name)}
                />
              </Field>
              <Field
                label="Degrees & certificates"
                required
                hint="Separate each one with a comma"
                //  e.g. MSc Physics, B.Ed"
                error={errors.qualifications}
              >
                <input
                  value={qualifications}
                  onChange={(e) => { setQualifications(e.target.value); clearFieldError("qualifications"); }}
                  maxLength={300}
                  placeholder="e.g. MSc Physics, B.Ed"
                  className={inp(!!errors.qualifications)}
                />
              </Field>
              <Field label="About the teacher" required hint="Shown on their card and profile page" error={errors.description}>
                <textarea
                  value={description}
                  onChange={(e) => { setDescription(e.target.value); clearFieldError("description"); }}
                  rows={3}
                  maxLength={500}
                  placeholder="e.g. 8 years teaching Physics for Class 9–12, focused on concepts and board exam preparation."
                  className={inp(!!errors.description) + " resize-none"}
                />
                <div className="flex justify-end mt-0.5">
                  <span className={`text-xs ${description.length > 470 ? "text-red-500" : "text-gray-400"}`}>
                    {description.length}/500
                  </span>
                </div>
              </Field>
              <Field label="Demo class video link" required hint="A YouTube link students can watch before booking" error={errors.demoClass}>
                <input
                  value={demoClass}
                  onChange={(e) => { setDemoClass(e.target.value); clearFieldError("demoClass"); }}
                  placeholder="https://youtu.be/..."
                  className={inp(!!errors.demoClass)}
                />
              </Field>
              <AdminToggle
                label="Show on home page"
                description={
                  isFeatured
                    ? "Appears in “Meet Our Top Faculty” on the home page (max 8 at a time)"
                    : "Not shown on the home page — turn on to feature this teacher"
                }
                checked={isFeatured}
                onChange={setIsFeatured}
              />
            </Section>
            )}

            {/* â"€â"€ Image â"€â"€ */}
            {show("photo") && (
            <Section hideTitle title="Photo">
              <p className="text-sm font-medium text-gray-700">
                Faculty photo<span className="text-[#FF6B5E] ml-0.5" aria-hidden>*</span>
              </p>
              <FacultyImageField
                value={imageUrl}
                name={name}
                error={errors.image}
                onChange={(file, url) => {
                  clearFieldError("image");
                  setImageFile(file);
                  setImageUrl(url);
                }}
                onError={(message) => setErrors((prev) => ({ ...prev, image: message }))}
              />
            </Section>
            )}

            {/* â"€â"€ Subjects â"€â"€ */}
            {show("subjects") && (
            <Section hideTitle title="Subjects & fees">
              <div>
                <p className="text-sm font-medium text-gray-700">
                  Subjects you teach<span className="text-[#FF6B5E] ml-0.5" aria-hidden>*</span>
                </p>
                <p className="text-xs text-gray-400 mt-0.5">Pick a syllabus and subject, tick the classes, then enter the fee per hour. Use “Add another subject” for the next one.</p>
              </div>
              {errors.subjects && (
                <p className="text-xs text-red-500 mb-2">{errors.subjects}</p>
              )}
              <div className="space-y-4">
                {blocks.map((b, idx) => {
                  const subjectOptions = b.syllabusId ? subjectsForSyllabus(b.syllabusId) : [];
                  const loadingCatalog = !!b.syllabusId && !catalog[b.syllabusId];
                  const dupes = duplicateClasses(b);
                  const picked = b.classIds.filter((c) => classAvailable(b, c));
                  return (
                    <div key={b.id} className="rounded-xl border border-[#E4DDF2] bg-[#FAF8FE] p-3 sm:p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="m-0 text-xs font-semibold text-gray-500">
                          Subject {idx + 1}
                          {b.subjectName && b.syllabusId && (
                            <span className="ml-1.5 font-normal text-gray-400">
                              · {b.subjectName} · {syllabusName(b.syllabusId)}
                            </span>
                          )}
                        </p>
                        {blocks.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeBlock(b.id)}
                            className="text-xs font-medium text-red-500 hover:text-red-700"
                          >
                            Remove
                          </button>
                        )}
                      </div>

                      {/* Syllabus + subject */}
                      <div className="grid grid-cols-2 gap-2">
                        <SearchableSelect
                          value={b.syllabusId}
                          onChange={(v) => { setBlockSyllabus(b.id, v); clearFieldError("subjects"); }}
                          options={syllabuses.map((s) => ({ value: s._id, label: s.name }))}
                          placeholder="Syllabus"
                        />
                        <SearchableSelect
                          value={b.subjectName}
                          onChange={(v) => { setBlockSubject(b.id, v); clearFieldError("subjects"); }}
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
                            {classes.map((c) => {
                              const available = classAvailable(b, c._id);
                              const on = b.classIds.includes(c._id);
                              return (
                                <button
                                  key={c._id}
                                  type="button"
                                  aria-pressed={on}
                                  disabled={!available && !on}
                                  title={available ? "" : `${b.subjectName} is not set up for ${c.name} (${syllabusName(b.syllabusId)})`}
                                  onClick={() => { toggleBlockClass(b.id, c._id); clearFieldError("subjects"); }}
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
                              {dupes.map(className).join(", ")} already added in an earlier block — it is saved once.
                            </p>
                          )}
                        </div>
                      )}

                      {/* Fee */}
                      {picked.length > 0 && (
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs text-gray-500">Fee per hour<span className="text-[#FF6B5E] ml-0.5" aria-hidden>*</span></span>
                            <span className="text-gray-500 text-xs">{String.fromCharCode(8377)}</span>
                            <input
                              type="number"
                              min={1}
                              value={b.fee || String()}
                              disabled={b.customFees}
                              onChange={(e) => { updateBlock(b.id, { fee: Number(e.target.value) || 0 }); clearFieldError("subjects"); }}
                              placeholder="Fee"
                              className="w-24 h-9 px-2 border border-[#E4DDF2] rounded-lg bg-white text-[#2A1650] text-sm tabular-nums focus:outline-none focus:border-[#6D35D9] focus:ring-[3px] focus:ring-[#6D35D9]/15 disabled:opacity-50"
                            />
                            <span className="text-xs text-gray-400">
                              /hr {b.customFees ? "" : `for ${picked.length === 1 ? "this class" : `all ${picked.length} classes`}`}
                            </span>
                          </div>
                          {picked.length > 1 && (
                            <label className="inline-flex items-center gap-2 text-xs text-[#6D35D9] cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={b.customFees}
                                onChange={(e) =>
                                  updateBlock(b.id, {
                                    customFees: e.target.checked,
                                    // start every class at the common fee
                                    fees: e.target.checked
                                      ? Object.fromEntries(picked.map((c) => [c, b.fees[c] || b.fee]))
                                      : b.fees,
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
                                  <span className="flex-1 font-medium text-[#2A1650]">{className(c)}</span>
                                  <span className="text-gray-500">{String.fromCharCode(8377)}</span>
                                  <input
                                    type="number"
                                    min={1}
                                    value={b.fees[c] || String()}
                                    onChange={(e) => { updateBlock(b.id, { fees: { ...b.fees, [c]: Number(e.target.value) || 0 } }); clearFieldError("subjects"); }}
                                    className="w-16 h-7 px-1.5 border border-[#E4DDF2] rounded-md text-[#2A1650] tabular-nums focus:outline-none focus:border-[#6D35D9]"
                                    aria-label={`Fee for ${className(c)}`}
                                  />
                                </label>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={addBlock}
                className="mt-3 inline-flex items-center h-9 px-4 rounded-full text-sm font-semibold text-[#6D35D9] bg-[#F4F1FA] hover:bg-[#EDE6FB]"
              >
                + Add another subject
              </button>
            </Section>
            )}

            {/* ── Time Slots ── */}
            {show("times") && (
            <Section hideTitle title="Class times">
              <p className="text-sm font-medium text-gray-700">
                Class times<span className="text-[#FF6B5E] ml-0.5" aria-hidden>*</span>
              </p>
              {errors.slots && (
                <p className="text-xs text-red-500 mb-2">{errors.slots}</p>
              )}

              {(
                /* ── time-first table (create: all subjects · edit: only newly added subjects) ── */
                (() => {
                  const allVariants = subjectGroups.flatMap((g) => {
                    const syllabusName = syllabuses.find((s) => s._id === g.syllabusId)?.name ?? "";
                    const className    = classes.find((c) => c._id === g.classId)?.name ?? "";
                    return g.selectedVariants.map((v) => ({
                      variantId: v._id,
                      label: [v.subjectName, className, syllabusName].filter(Boolean).join(" · "),
                    }));
                  }).filter((v) => mode === "create" || newVariantIdsNow.has(v.variantId));
                  const activeId = allVariants.some((v) => v.variantId === scheduleVariantId)
                    ? scheduleVariantId
                    : allVariants[0]?.variantId ?? "";
                  const active = allVariants.find((v) => v.variantId === activeId);
                  const others = allVariants.filter((v) => v.variantId !== activeId).map((v) => v.variantId);
                  const variantIds = allVariants.map((v) => v.variantId);
                  /* the grid being edited: the shared schedule, or the open subject's */
                  const gridKey = sameSchedule ? ALL_SUBJECTS : activeId;
                  const gridLabel = sameSchedule
                    ? `all ${allVariants.length} subject${allVariants.length === 1 ? "" : "s"}`
                    : active?.label ?? "";
                  const gridSlots = timeRows.reduce((n, r) => n + rowDays(r, gridKey).length, 0);
                  const totalSlots = variantIds.reduce((n, v) => n + slotCount(v), 0);
                  const pill = "h-8 px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer";
                  const quickFills: { label: string; days: Weekday[] }[] = [
                    { label: "Every day", days: [...WEEKDAYS] },
                    { label: "Mon – Fri", days: ["mon", "tue", "wed", "thu", "fri"] },
                    { label: "Sat – Sun", days: ["sat", "sun"] },
                  ];
                  return (
                    <div className="space-y-4">
                      {/* ── 1. Times of day ── */}
                      <div className="rounded-xl border border-[#E4DDF2] p-3 sm:p-4 space-y-3">
                        <p className="m-0 text-xs font-semibold text-[#2A1650]">
                          1. Times of day <span className="font-normal text-gray-500">— each class is 1 hour</span>
                        </p>
                        {/* add a range: 11 AM to 6 PM → 11, 12, …, 5 PM */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-gray-500 w-12">From</span>
                          <TimeInput key={`from-${rangeKey}`} value={rangeFrom} onChange={(v) => { setRangeFrom(v); setSlotError(""); }} />
                          <span className="text-xs text-gray-500">to</span>
                          <TimeInput key={`to-${rangeKey}`} value={rangeTo} onChange={(v) => { setRangeTo(v); setSlotError(""); }} />
                          <button
                            type="button"
                            onClick={handleAddRange}
                            disabled={!rangeFrom || !rangeTo}
                            className="shrink-0 h-10 px-4 inline-flex items-center rounded-full text-sm font-semibold text-white bg-[#6D35D9] hover:bg-[#5B2BC0] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            + Add hourly times
                          </button>
                        </div>
                        {/* or a single time */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-gray-500 w-12">or one</span>
                          <TimeInput
                            key={newRowTimeKey}
                            value={newRowTime}
                            onChange={(v) => { setNewRowTime(v); setSlotError(""); }}
                            hasError={!!slotError}
                          />
                          <button
                            type="button"
                            onClick={handleAddTimeRow}
                            disabled={!newRowTime}
                            className="shrink-0 h-10 px-4 inline-flex items-center rounded-full text-sm font-semibold text-[#6D35D9] bg-[#F4F1FA] cursor-pointer hover:bg-[#EDE6FB] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            + Add time
                          </button>
                        </div>
                        {slotError && <p className="m-0 text-xs text-red-500">{slotError}</p>}
                        {timeRows.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {timeRows.map((r) => (
                              <span key={r.time} className="inline-flex items-center gap-1 pl-2.5 pr-1 h-7 rounded-full bg-[#F4F1FA] text-xs font-semibold text-[#2A1650]">
                                {formatTimeAMPM(r.time)}
                                <button
                                  type="button"
                                  onClick={() => handleRemoveTimeRow(r.time)}
                                  className="w-5 h-5 rounded-full text-gray-400 hover:text-red-500 hover:bg-white leading-none"
                                  aria-label={`Remove ${formatTimeAMPM(r.time)}`}
                                  title="Remove this time"
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {allVariants.length === 0 ? (
                        <p className="text-xs text-gray-400 text-center py-2">Add subjects in the previous step first.</p>
                      ) : timeRows.length === 0 ? (
                        <p className="text-xs text-gray-400 text-center py-2">
                          Add the tutor's times above (for example from 11:00 AM to 6:00 PM), then pick the days.
                        </p>
                      ) : (
                        <div className="rounded-xl border border-[#E4DDF2] p-3 sm:p-4 space-y-3">
                          <p className="m-0 text-xs font-semibold text-[#2A1650]">2. Days</p>

                          {/* same times for all subjects (default) / different per subject */}
                          {allVariants.length > 1 && (
                            <div className="grid sm:grid-cols-2 gap-2" role="radiogroup" aria-label="Schedule type">
                              {[
                                { same: true, title: `Same times for all ${allVariants.length} subjects`, hint: "One schedule, used for every subject" },
                                { same: false, title: "Different times per subject", hint: "Set each subject separately" },
                              ].map((o) => {
                                const on = sameSchedule === o.same;
                                return (
                                  <button
                                    key={String(o.same)}
                                    type="button"
                                    role="radio"
                                    aria-checked={on}
                                    onClick={() => handleSetSameSchedule(o.same, variantIds, activeId)}
                                    className={`text-left rounded-xl border px-3 py-2.5 transition-colors ${
                                      on ? "border-[#6D35D9] bg-[#F4F1FA]" : "border-[#E4DDF2] bg-white hover:border-[#CBB9F0]"
                                    }`}
                                  >
                                    <span className="flex items-center gap-2 text-sm font-semibold text-[#2A1650]">
                                      <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${on ? "border-[#6D35D9]" : "border-gray-300"}`}>
                                        {on && <span className="w-2 h-2 rounded-full bg-[#6D35D9]" />}
                                      </span>
                                      {o.title}
                                    </span>
                                    <span className="block mt-0.5 ml-6 text-xs text-gray-500">{o.hint}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {/* Subject tabs (only when times differ per subject) */}
                          {!sameSchedule && (
                            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Subject">
                              {allVariants.map((v) => {
                                const on = v.variantId === activeId;
                                const n = slotCount(v.variantId);
                                return (
                                  <button
                                    key={v.variantId}
                                    type="button"
                                    role="tab"
                                    aria-selected={on}
                                    onClick={() => setScheduleVariantId(v.variantId)}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-full border font-semibold transition-colors ${
                                      on
                                        ? "bg-[#6D35D9] border-[#6D35D9] text-white"
                                        : "bg-white border-[#E4DDF2] text-[#655B7E] hover:border-[#6D35D9] hover:text-[#6D35D9]"
                                    }`}
                                  >
                                    {v.label}
                                    <span className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] inline-flex items-center justify-center ${
                                      on ? "bg-white/25 text-white" : n > 0 ? "bg-[#EDE6FB] text-[#6D35D9]" : "bg-red-50 text-red-500"
                                    }`}>
                                      {n}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {/* Quick fill */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs text-gray-500 mr-1">Quick fill:</span>
                            {quickFills.map((q) => (
                              <button
                                key={q.label}
                                type="button"
                                onClick={() => { handleFillAllRows(gridKey, q.days); clearFieldError("slots"); }}
                                className={`${pill} text-[#6D35D9] bg-[#F4F1FA] hover:bg-[#EDE6FB]`}
                              >
                                {q.label}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => handleFillAllRows(gridKey, [])}
                              className={`${pill} bg-white border border-[#E4DDF2] text-gray-500 hover:text-red-500 hover:border-red-200`}
                            >
                              Clear
                            </button>
                          </div>
                          <p className="m-0 text-[11px] text-gray-500">
                            Tip: tap a <b>day</b> to switch it on or off for every time (e.g. Every day, then tap FRI to remove Friday).
                            Tap <b>All</b> on a row to do the same for one time.
                          </p>

                          {/* Weekly grid */}
                          <div className="border border-gray-200 rounded-lg overflow-x-auto">
                            <table className="w-full min-w-[420px] border-collapse text-sm">
                              <thead>
                                <tr className="bg-gray-50 border-b border-gray-200">
                                  <th className="text-left px-3 py-2 text-[11px] font-semibold text-gray-500 uppercase tracking-wide w-[92px]">Time</th>
                                  {WEEKDAYS.map((d) => {
                                    const onRows = timeRows.filter((r) => rowDays(r, gridKey).includes(d)).length;
                                    const state = onRows === 0 ? "off" : onRows === timeRows.length ? "on" : "some";
                                    return (
                                      <th key={d} className="px-0.5 py-1.5 text-center">
                                        {/* day switch: on for every time / off for every time */}
                                        <button
                                          type="button"
                                          role="switch"
                                          aria-checked={state === "on" ? "true" : state === "some" ? "mixed" : "false"}
                                          onClick={() => { handleToggleColumn(gridKey, d); clearFieldError("slots"); }}
                                          title={state === "on" ? `Turn ${DAY_LONG[d]} off for every time` : `Turn ${DAY_LONG[d]} on for every time`}
                                          className={`w-10 h-7 rounded-full text-[11px] font-bold uppercase tracking-wide border transition-colors cursor-pointer ${
                                            state === "on"
                                              ? "bg-[#6D35D9] border-[#6D35D9] text-white"
                                              : state === "some"
                                                ? "bg-[#EDE6FB] border-[#CBB9F0] text-[#6D35D9]"
                                                : "bg-white border-[#E4DDF2] text-gray-400 hover:border-[#6D35D9] hover:text-[#6D35D9]"
                                          }`}
                                        >
                                          {DAY_SHORT[d]}
                                        </button>
                                      </th>
                                    );
                                  })}
                                  <th className="w-[44px]" />
                                </tr>
                              </thead>
                              <tbody>
                                {timeRows.map((row) => {
                                  const days = rowDays(row, gridKey);
                                  const full = days.length === WEEKDAYS.length;
                                  return (
                                    <tr key={row.time} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/50">
                                      <td className="px-3 py-1.5 font-semibold text-gray-800 whitespace-nowrap">{formatTimeAMPM(row.time)}</td>
                                      {WEEKDAYS.map((d) => {
                                        const on = days.includes(d);
                                        return (
                                          <td key={d} className="px-0.5 py-1.5 text-center">
                                            <button
                                              type="button"
                                              aria-pressed={on}
                                              aria-label={`${gridLabel}: ${DAY_LONG[d]} ${formatTimeAMPM(row.time)}`}
                                              onClick={() => { handleToggleDay(row.time, gridKey, d); clearFieldError("slots"); }}
                                              className={`w-8 h-8 rounded-lg border text-xs font-bold transition-colors ${
                                                on
                                                  ? "bg-[#6D35D9] border-[#6D35D9] text-white"
                                                  : "bg-white border-[#E4DDF2] text-transparent hover:border-[#6D35D9]"
                                              }`}
                                            >
                                              ✓
                                            </button>
                                          </td>
                                        );
                                      })}
                                      <td className="px-1 py-1.5 text-center">
                                        <button
                                          type="button"
                                          onClick={() => { handleToggleRowAllDays(row.time, gridKey); clearFieldError("slots"); }}
                                          className="h-6 px-2 rounded-full bg-[#F4F1FA] text-[10px] font-semibold text-[#6D35D9] hover:bg-[#EDE6FB] whitespace-nowrap"
                                          title={full ? "Untick every day at this time" : "Tick every day at this time"}
                                        >
                                          {full ? "None" : "All"}
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {!sameSchedule && others.length > 0 && (
                              <button
                                type="button"
                                onClick={() => { handleCopySchedule(activeId, others); clearFieldError("slots"); toast.success("Schedule copied to all subjects"); }}
                                className={`${pill} text-[#6D35D9] bg-[#F4F1FA] hover:bg-[#EDE6FB]`}
                              >
                                Copy this schedule to all subjects
                              </button>
                            )}
                            <span className="text-[11px] text-gray-500 ml-auto">
                              {gridSlots} class{gridSlots === 1 ? "" : "es"} a week for {gridLabel}
                              {allVariants.length > 1 && ` · ${totalSlots} slots in total`}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()
              )}
            </Section>
            )}

            {/* â"€â"€ Chapter Slots â"€â"€ */}
            {show("chapters") && (
            <Section hideTitle title="Chapter-wise classes (optional)">
              {errors.chapters && (
                <p className="text-xs text-red-500 mb-2">{errors.chapters}</p>
              )}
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
                    selected={chapterPicks}
                    onChange={(next) => { setChapterPicks(next); setChapterError(""); }}
                    loadOptions={searchChapters}
                    pageSize={CHAPTER_SEARCH_LIMIT}
                    disabledValues={chapterSlots.map((c) => c.chapter)}
                    disabledHint="Added"
                    emptyText="No chapters match"
                  />
                </div>
                <AdminButton variant="soft" onClick={handleAddChapterSlot} disabled={chapterPicks.length === 0} className="shrink-0">
                  {chapterPicks.length > 1 ? `+ Add ${chapterPicks.length} chapters` : "+ Add chapter"}
                </AdminButton>
              </div>
              {chapterError && (
                <p className="text-xs text-red-500 mt-0.5">{chapterError}</p>
              )}

              {/* Active chapter slots */}
              {chapterSlots.some((cs) => cs.isAvailable) && (
                <div className="mt-3">
                  <p className="text-xs font-medium text-gray-500 mb-1">{mode === "create" ? "Added chapters" : "Active"}</p>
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
                              onClick={() => handleBlockChapterSlot(cs)}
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
                      .map((cs) => (
                        <span
                          key={cs.id ?? cs.chapter}
                          className="flex items-center gap-1 h-7 px-2.5 text-xs bg-[#FAF8FE] border border-[#E4DDF2] rounded-full text-[#8A80A3]"
                        >
                          {cs.label ?? cs.chapter}
                          <button
                            type="button"
                            onClick={() => handleUnblockChapterSlot(cs)}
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
            </Section>
            )}
            {show("summary") && (
              <div className="space-y-3">
                <SummaryCard title="Profile & photo" changed={profileChanged || photoChanged} onEdit={() => goToStep(stepNo("profile"))}>
                  <div className="flex gap-3">
                    {imageUrl && (
                      <img src={imageUrl} alt="" className="w-24 aspect-[7/5] rounded-lg object-cover shrink-0 border border-[#E4DDF2]" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#2A1650]">{name}</p>
                      <p className="text-xs font-semibold text-[#FF6B5E] mt-0.5">
                        {qualifications.split(",").map((q) => q.trim()).filter(Boolean).join(" · ")}
                      </p>
                      <p className="text-xs text-gray-500 mt-1 line-clamp-3">{description}</p>
                      {photoChanged && <p className="mt-1 text-[11px] font-semibold text-[#FF6B5E]">New photo</p>}
                    </div>
                  </div>
                  <div className="mt-3 grid gap-1 text-xs">
                    <p className="text-gray-500 truncate">
                      Demo video:{" "}
                      <a href={demoClass} target="_blank" rel="noreferrer" className="text-[#6D35D9] hover:underline">
                        {demoClass}
                      </a>
                    </p>
                    <p className="text-gray-500">
                      Home page: <span className="font-semibold text-[#2A1650]">{isFeatured ? "Shown" : "Not shown"}</span>
                    </p>
                  </div>
                </SummaryCard>

                <SummaryCard title="Subjects & fees" changed={subjectsChanged} onEdit={() => goToStep(stepNo("subjects"))}>
                  {/* one line per subject: "Mathematics · State · 8th, 9th, 10th · ₹400/hr" */}
                  <ul className="m-0 pl-0 list-none space-y-2">
                    {blocks
                      .filter((b) => b.syllabusId && b.subjectName && b.classIds.some((c) => classAvailable(b, c)))
                      .map((b) => {
                        const cls = b.classIds.filter((c) => classAvailable(b, c));
                        const fees = cls.map((c) => blockFee(b, c));
                        const sameFee = fees.every((f) => f === fees[0]);
                        return (
                          <li key={b.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm">
                            <span className="text-[#2A1650]">
                              <b className="font-semibold">{b.subjectName}</b>
                              <span className="text-gray-500"> · {syllabusName(b.syllabusId)} · {cls.map(className).join(", ")}</span>
                            </span>
                            <span className="font-semibold text-[#2A1650] whitespace-nowrap">
                              {sameFee
                                ? <>{String.fromCharCode(8377)}{fees[0] ?? 0}<span className="text-xs font-normal text-gray-400">/hr</span></>
                                : <span className="text-xs font-normal text-gray-600">
                                    {cls.map((c) => `${className(c)} ${String.fromCharCode(8377)}${blockFee(b, c)}`).join(" · ")} /hr
                                  </span>}
                            </span>
                          </li>
                        );
                      })}
                  </ul>
                  <p className="m-0 mt-2 text-xs text-gray-400">
                    {subjectGroups.reduce((n, g) => n + g.selected.length, 0)} subject + class combinations in total
                  </p>
                </SummaryCard>

                {(mode === "create" || newVariantIdsNow.size > 0) && (<>
                <SummaryCard title={mode === "create" ? "Class times" : "New class times"} changed={mode === "edit"} onEdit={() => goToStep(stepNo("times"))}>
                  {(() => {
                    /* subjects shown in this summary, grouped by identical weekly schedule */
                    const vids = [...variantLabel.keys()].filter((vid) => mode === "create" || newVariantIdsNow.has(vid));
                    const scheduleOf = (vid: string) =>
                      timeRows.map((r) => ({ time: r.time, days: rowDays(r, scheduleKey(vid)) }));
                    const groups = new Map<string, { vids: string[]; rows: { time: string; days: Weekday[] }[] }>();
                    for (const vid of vids) {
                      const rows = scheduleOf(vid);
                      const sig = rows.map((r) => `${r.time}=${r.days.join(",")}`).join("|");
                      if (!groups.has(sig)) groups.set(sig, { vids: [], rows });
                      groups.get(sig)!.vids.push(vid);
                    }
                    const total = vids.reduce((n, v) => n + slotCount(v), 0);
                    const missing = vids.filter((v) => slotCount(v) === 0);
                    return (
                      <div className="space-y-3">
                        <p className="m-0 text-xs text-gray-500">
                          <b className="text-[#2A1650]">{total}</b> bookable slot{total === 1 ? "" : "s"} for{" "}
                          {vids.length} subject{vids.length === 1 ? "" : "s"}
                        </p>
                        {missing.length > 0 && (
                          <p className="m-0 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
                            No times yet for: {missing.map((v) => variantLabel.get(v)).join(", ")}
                          </p>
                        )}
                        {[...groups.values()]
                          .filter((g) => g.rows.some((r) => r.days.length > 0))
                          .map((g) => {
                            const usedRows = g.rows.filter((r) => r.days.length > 0);
                            return (
                              <div key={g.vids.join(",")} className="rounded-xl border border-[#E4DDF2] bg-white p-3">
                                <div className="flex flex-wrap gap-1.5 mb-2">
                                  {/* one chip per subject + syllabus, with its classes: "Mathematics · State · 8th, 9th, 10th" */}
                                  {(() => {
                                    const chips = new Map<string, { subject: string; syllabus: string; classes: string[] }>();
                                    for (const grp of subjectGroups) {
                                      for (const sv of grp.selectedVariants) {
                                        if (!g.vids.includes(sv._id)) continue;
                                        const key = `${sv.subjectName}__${grp.syllabusId}`;
                                        if (!chips.has(key)) chips.set(key, { subject: sv.subjectName, syllabus: syllabusName(grp.syllabusId), classes: [] });
                                        chips.get(key)!.classes.push(className(grp.classId));
                                      }
                                    }
                                    return [...chips.entries()].map(([k, c]) => (
                                      <span key={k} className="px-2 py-0.5 rounded-full bg-[#F4F1FA] text-[11px] font-semibold text-[#6D35D9]">
                                        {c.subject} · {c.syllabus} · {c.classes.join(", ")}
                                      </span>
                                    ));
                                  })()}
                                </div>
                                <ul className="m-0 mb-2 pl-0 list-none space-y-0.5">
                                  {describeSchedule(usedRows).map((line) => (
                                    <li key={line} className="text-sm font-semibold text-[#2A1650]">{line}</li>
                                  ))}
                                </ul>
                                {/* dot grid: times × days */}
                                <div className="overflow-x-auto">
                                  <table className="border-collapse text-[11px]">
                                    <thead>
                                      <tr>
                                        <th />
                                        {WEEKDAYS.map((d) => (
                                          <th key={d} className="w-8 pb-1 font-semibold text-gray-400 uppercase">{DAY_SHORT[d].slice(0, 2)}</th>
                                        ))}
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {usedRows.map((r) => (
                                        <tr key={r.time}>
                                          <td className="pr-3 py-0.5 text-gray-500 whitespace-nowrap">{formatTimeAMPM(r.time)}</td>
                                          {WEEKDAYS.map((d) => (
                                            <td key={d} className="text-center py-0.5">
                                              <span
                                                className={`inline-block w-2.5 h-2.5 rounded-full ${r.days.includes(d) ? "bg-[#6D35D9]" : "bg-[#EDE6FB]"}`}
                                                aria-label={r.days.includes(d) ? `${DAY_LONG[d]} ${formatTimeAMPM(r.time)}` : undefined}
                                              />
                                            </td>
                                          ))}
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            );
                          })}
                        {timeRows.some((r) => vids.every((v) => rowDays(r, scheduleKey(v)).length === 0)) && (
                          <p className="m-0 text-xs text-gray-400">
                            Times with no days ticked are not created:{" "}
                            {timeRows
                              .filter((r) => vids.every((v) => rowDays(r, scheduleKey(v)).length === 0))
                              .map((r) => formatTimeAMPM(r.time))
                              .join(", ")}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </SummaryCard>

                {mode === "create" && (
                <SummaryCard title="Chapter classes" onEdit={() => goToStep(stepNo("chapters"))}>
                  {chapterSlots.length === 0 ? (
                    <p className="text-sm text-gray-400">None added (optional)</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {chapterSlots.map((cs) => (
                        <span key={cs.chapter} className="px-2.5 py-1 rounded-full bg-[#F4F1FA] text-xs font-medium text-[#6D35D9]">
                          {cs.label ?? cs.chapter}
                        </span>
                      ))}
                    </div>
                  )}
                </SummaryCard>
                )}
                </>)}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-[#EFE9FA] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 bg-white rounded-b-2xl">
            <AdminButton
              variant="outline"
              onClick={step === 0 ? onClose : () => goToStep(step - 1)}
              disabled={isLoading}
            >
              {step === 0 ? "Cancel" : "Back"}
            </AdminButton>
            <div className="flex items-center gap-2">
              {/* Edit: save from any step (full validation; jumps to the step with an error) */}
              {mode === "edit" && step < lastStep && (
                <AdminButton variant="soft" onClick={handleSubmit} loading={isLoading}>
                  {uploading ? "Uploading…" : saving ? "Saving…" : "Save changes"}
                </AdminButton>
              )}
              {step < lastStep ? (
                <AdminButton onClick={goNext} disabled={isLoading}>
                  {stepKey === "chapters" && chapterSlots.length === 0 ? "Skip" : "Next"}
                </AdminButton>
              ) : (
                <AdminButton onClick={handleSubmit} loading={isLoading}>
                  {uploading ? "Uploading…" : saving ? "Saving…" : mode === "create" ? "Create faculty" : "Save changes"}
                </AdminButton>
              )}
            </div>
          </div>
        </div>
      </div>

    </>
  );
}

/* ================================================================== */
/* SMALL HELPERS                                                        */
/* ================================================================== */

function WizardStepper({
  steps,
  step,
  onGo,
}: {
  steps: { title: string; hint: string }[];
  step: number;
  onGo: (i: number) => void;
}) {
  return (
    <div className="px-4 sm:px-6 pt-4 pb-3 border-b border-[#EFE9FA]">
      {/* phones: compact */}
      <div className="sm:hidden">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold text-[#2A1650]">{steps[step].title}</p>
          <span className="text-xs text-gray-400 shrink-0">
            Step {step + 1} of {steps.length}
          </span>
        </div>
        <p className="text-xs text-gray-500 mt-0.5">{steps[step].hint}</p>
        <div className="mt-2.5 h-1.5 rounded-full bg-[#FFE3DF] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#FF6B5E] transition-[width] duration-300"
            style={{ width: `${((step + 1) / steps.length) * 100}%` }}
          />
        </div>
      </div>

      {/* tablet & laptop: full stepper */}
      <ol className="hidden sm:flex items-start">
        {steps.map((st, i) => {
          const done = i < step;
          const current = i === step;
          return (
            <li key={st.title} className="relative flex-1">
              {i > 0 && (
                <span
                  aria-hidden
                  className={`absolute top-[11px] right-1/2 w-full h-0.5 transition-colors ${i <= step ? "bg-[#FF6B5E]" : "bg-[#E4DDF2]"}`}
                />
              )}
              <button
                type="button"
                onClick={() => onGo(i)}
                aria-current={current ? "step" : undefined}
                aria-label={`Go to ${st.title}`}
                className="group relative z-[1] w-full flex flex-col items-center cursor-pointer focus:outline-none"
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200 group-focus-visible:ring-4 group-focus-visible:ring-[#6D35D9]/20 ${
                    current
                      ? "bg-[#FF6B5E] ring-4 ring-[#FFE3DF]"
                      : done
                      ? "bg-[#FF6B5E] group-hover:bg-[#F25445]"
                      : "bg-white border-2 border-[#E4DDF2] group-hover:border-[#FFB3AB]"
                  }`}
                >
                  {done ? (
                    <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M4.5 10.5l3.5 3.5 7.5-8" />
                    </svg>
                  ) : current ? (
                    <span className="w-2 h-2 rounded-full bg-white" />
                  ) : null}
                </span>
                <span
                  className={`mt-1.5 px-1 text-[11px] font-semibold text-center leading-tight transition-colors ${
                    current ? "text-[#2A1650]" : done ? "text-[#2A1650]/70 group-hover:text-[#2A1650]" : "text-gray-400 group-hover:text-[#2A1650]/70"
                  }`}
                >
                  {st.title}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function SummaryCard({
  title,
  onEdit,
  changed = false,
  children,
}: {
  title: string;
  onEdit: () => void;
  /** edit mode: something in this card differs from the saved faculty */
  changed?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[#E4DDF2] bg-[#FAF8FE] p-4">
      <div className="flex items-center justify-between gap-3 mb-2.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#2A1650]/70">
          {title}
          {changed && (
            <span className="ml-2 px-1.5 py-0.5 rounded-md bg-[#FFE3DF] text-[10px] font-bold tracking-wide text-[#C8372D] align-middle">
              CHANGED
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={onEdit}
          className="h-7 px-3 rounded-full bg-white border border-[#E4DDF2] text-xs font-semibold text-[#6D35D9] hover:bg-[#F4F1FA] cursor-pointer"
        >
          Edit
        </button>
      </div>
      {children}
    </div>
  );
}

function Section({
  title,
  hideTitle = false,
  children,
}: {
  title: string;
  /** The wizard stepper already shows the title */
  hideTitle?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-3">
      {!hideTitle && <p className="text-sm font-semibold text-gray-800 border-b pb-1">{title}</p>}
      {children}
    </div>
  );
}

function Field({
  label,
  hint,
  error,
  required,
  optional,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  /** coral * after the label */
  required?: boolean;
  /** small "Optional" tag after the label */
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-[#FF6B5E] ml-0.5" aria-hidden>*</span>}
        {optional && <span className="ml-1.5 px-1.5 py-0.5 rounded-md bg-[#F4F1FA] text-[10px] font-semibold uppercase tracking-wide text-[#6D35D9] align-middle">Optional</span>}
      </label>
      {hint && <p className="text-xs text-gray-400">{hint}</p>}
      {children}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

/** text input style — same as every other admin form */
const inp = (hasError: boolean) => adminInputCls(hasError);

