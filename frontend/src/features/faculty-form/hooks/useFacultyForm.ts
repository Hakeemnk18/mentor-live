import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { formatTimeAMPM } from "../../../shared/utils/time.utils";
import { WEEKDAYS, type Weekday } from "../../../shared/utils/day.utils";
import type { AsyncOption } from "../../admin/components/ui";
import { setFacultyChapterSlotAvailability } from "../../../api/faculty.api";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import { uploadToCloudinary } from "../../../shared/utils/cloudinary";
import type { FacultyModalData, ImagePayload, SubjectGroup, SubjectSlotGroup } from "../../../shared/types/faculty.types";
import type {
  ChapterSlotState,
  FacultyFormMode,
  FacultyFormOptions,
  FacultySubmitPayload,
  StepKey,
  SubjectBlock,
  SubjectCatalog,
  TimeRow,
} from "../types";
import { ALL_SUBJECTS, STEP_META } from "../constants";
import { rowDays, sortDays, toHHMM, toMinutes, timeStringToISOSlot } from "../utils/schedule.utils";
import {
  blockVariantId,
  buildSubjectGroups,
  fetchSyllabusCatalog,
  makeEmptyBlock,
} from "../utils/subject.utils";

/** Simple shape checks; the server has the full rules (zod) */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** "+91" followed by 10 digits, the format the phone code is sent to */
const PHONE_RE = /^\+91\d{10}$/;

export type UseFacultyFormArgs = {
  open: boolean;
  mode: FacultyFormMode;
  /** edit mode: the saved faculty */
  initialData?: FacultyModalData;
  /** edit mode: needed so chapter block/unblock can call the API directly */
  facultyId?: string;
  syllabuses: { _id: string; name: string }[];
  classes: { _id: string; name: string }[];
  options: FacultyFormOptions;
};

/**
 * All state and rules of the faculty form, shared by the admin modal and the public sign-up.
 * Step components only read from the object this returns and call its handlers.
 */
export function useFacultyForm({ open, mode, initialData, facultyId, syllabuses, classes, options }: UseFacultyFormArgs) {
  /* ---------- Profile ---------- */
  const [name, setName] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [description, setDescription] = useState("");
  const [demoClass, setDemoClass] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);

  /* ---------- Contact (public sign-up only) ---------- */
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhoneState] = useState("");
  /** The phone passed the code check. Changing the phone clears it. */
  const [phoneVerified, setPhoneVerified] = useState(false);

  /* ---------- Photo ---------- */
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePayload, setImagePayload] = useState<ImagePayload | null>(null);
  const [uploading, setUploading] = useState(false);

  /* ---------- Subjects: one block per syllabus + subject, with its classes ---------- */
  const [blocks, setBlocks] = useState<SubjectBlock[]>([]);
  /** syllabusId → classId → subjects that exist for that class (loaded when a syllabus is picked) */
  const [catalog, setCatalog] = useState<SubjectCatalog>({});
  const catalogLoading = useRef(new Set<string>());

  /* ---------- Class times ---------- */
  const [timeRows, setTimeRows] = useState<TimeRow[]>([]);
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
  const [slotError, setSlotError] = useState("");

  /* ---------- Chapter slots ---------- */
  const [chapterSlots, setChapterSlots] = useState<ChapterSlotState[]>([]);
  const [chapterPicks, setChapterPicks] = useState<AsyncOption[]>([]);
  const [chapterWorking, setChapterWorking] = useState(false);
  const [chapterError, setChapterError] = useState("");

  /* ---------- Wizard ---------- */
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState(0);

  /* ================================================================ */
  /* INIT when the form opens                                           */
  /* ================================================================ */

  useEffect(() => {
    if (!open) return;

    setErrors({});
    setSlotError("");
    setChapterError("");
    setChapterPicks([]);
    setTimeRows([]);
    setSameSchedule(true);
    setRangeFrom("");
    setRangeTo("");
    setNewRowTime("");
    setStep(0);
    setContactEmail("");
    setContactPhoneState("");
    setPhoneVerified(false);

    if (mode === "create" || !initialData) {
      setName("");
      setQualifications("");
      setDescription("");
      setDemoClass("");
      setIsFeatured(false);
      setImageUrl(null);
      setImageFile(null);
      setImagePayload(null);
      setBlocks([makeEmptyBlock()]);
      setChapterSlots([]);
      return;
    }

    // Edit: fill everything from the saved faculty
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

    // Chapter slots: load ALL, keeping each one's isAvailable state
    setChapterSlots(
      (initialData.chapterSlots ?? []).map((cs) => ({
        id: cs.id,
        chapter: typeof cs.chapter === "string" ? cs.chapter : cs.chapter.id,
        label: typeof cs.chapter === "object" ? cs.chapter.name : undefined,
        pool: cs.pool ?? [],
        isAvailable: cs.isAvailable !== false,
      }))
    );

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
    setBlocks(
      [...byKey.values()].map((b) => {
        const prices = b.classIds.map((c) => b.fees[c] ?? 0);
        const same = prices.every((p) => p === prices[0]);
        return { ...b, fee: prices[0] ?? 0, customFees: !same };
      })
    ); // their syllabus catalogs load in the effect below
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

  /* ================================================================ */
  /* DERIVED DATA                                                       */
  /* ================================================================ */

  const subjectGroups: SubjectGroup[] = buildSubjectGroups(blocks, catalog);

  const syllabusName = (id: string) => syllabuses.find((s) => s._id === id)?.name ?? "";
  const className = (id: string) => classes.find((c) => c._id === id)?.name ?? "";

  /** Edit mode: subjects added in this edit (not on the saved faculty). They need class times. */
  const newVariantIds: Set<string> = (() => {
    if (mode !== "edit") return new Set<string>();
    const saved = new Set((initialData?.subjectOffering ?? []).map((o) => o.id));
    return new Set(subjectGroups.flatMap((g) => g.selected).filter((v) => !saved.has(v)));
  })();

  /** "Mathematics · Class 10 · CBSE" for each selected subject (errors, grid tabs, summary) */
  const variantLabel = new Map(
    subjectGroups.flatMap((g) => {
      const syllabusLabel = syllabusName(g.syllabusId);
      const classLabel = className(g.classId);
      return g.selectedVariants.map((v) => [v._id, [v.subjectName, classLabel, syllabusLabel].filter(Boolean).join(" · ")] as const);
    })
  );

  /** Subjects offered in a syllabus (any class), A → Z */
  const subjectsForSyllabus = (syllabusId: string): string[] =>
    [...new Set(Object.values(catalog[syllabusId] ?? {}).flat().map((v) => v.subjectName))].sort((a, b) => a.localeCompare(b));

  /** Is this subject set up for this class (or already saved on the tutor)? */
  const classAvailable = (b: SubjectBlock, classId: string) => !!blockVariantId(b, classId, catalog);

  /** Same syllabus + subject + class picked in an earlier block too */
  const duplicateClasses = (b: SubjectBlock): string[] =>
    b.classIds.filter((c) =>
      blocks.some((o) => o.id !== b.id && o.syllabusId === b.syllabusId && o.subjectName === b.subjectName && o.classIds.includes(c) && blocks.indexOf(o) < blocks.indexOf(b))
    );

  const isCatalogLoading = (syllabusId: string) => !!syllabusId && !catalog[syllabusId];

  /** Number of slots (day × time) ticked for one subject */
  const scheduleKey = (variantId: string) => (sameSchedule ? ALL_SUBJECTS : variantId);
  const slotCount = (variantId: string) =>
    timeRows.reduce((n, r) => n + rowDays(r, scheduleKey(variantId)).length, 0);

  /* ================================================================ */
  /* WIZARD: which steps this form shows                                */
  /* ================================================================ */

  const flow: StepKey[] =
    mode === "create"
      ? [
          "profile",
          "photo",
          "subjects",
          "times",
          ...(options.chapters ? (["chapters"] as StepKey[]) : []),
          ...(options.contact ? (["contact"] as StepKey[]) : []),
          "summary",
        ]
      : newVariantIds.size > 0
        ? ["profile", "photo", "subjects", "times", "summary"]
        : ["profile", "photo", "subjects", "summary"];
  const lastStep = flow.length - 1;
  const stepKey = flow[Math.min(step, lastStep)];
  const stepNo = (k: StepKey) => flow.indexOf(k);

  const goToStep = (i: number) => setStep(i);

  const goToStepKey = (k: StepKey) => {
    const i = stepNo(k);
    if (i >= 0) goToStep(i);
  };

  const clearFieldError = (field: string) =>
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });

  /* ================================================================ */
  /* VALIDATION                                                         */
  /* ================================================================ */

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
    if (options.demoClass) {
      if (!demoClass.trim()) {
        e.demoClass = "Demo class video link is required";
      } else {
        try { new URL(demoClass.trim()); } catch {
          e.demoClass = "Must be a valid URL (starting with https://)";
        }
      }
    }
    if (mode === "create" && !imageFile && !imagePayload) e.image = "Image is required";

    if (options.contact) {
      if (!EMAIL_RE.test(contactEmail.trim())) e.contactEmail = "Enter a valid email address";
      if (!PHONE_RE.test(contactPhone)) e.contactPhone = "Enter a 10-digit mobile number";
      else if (!phoneVerified) e.contactVerify = "Confirm the phone with the code we send";
    }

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
      const missingPrice = subjectGroups.some((g) => g.selected.some((id) => !g.prices[id] || g.prices[id] <= 0));
      if (missingPrice) e.subjects = "Enter a fee per hour for every subject";
    }

    if (mode === "create" || newVariantIds.size > 0) {
      const allVariants = mode === "create" ? allSelected : [...newVariantIds];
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
    return e;
  };

  /** Next: validate, but only block on this step's fields. */
  const goNext = () => {
    const errs = validate();
    const stepErrs = Object.fromEntries(Object.entries(errs).filter(([k]) => STEP_META[flow[step]].fields.includes(k)));
    if (Object.keys(stepErrs).length > 0) {
      setErrors((prev) => ({ ...prev, ...stepErrs }));
      toast.error("Please fix the highlighted fields");
      return;
    }
    goToStep(Math.min(step + 1, lastStep));
  };

  const goBack = () => goToStep(Math.max(step - 1, 0));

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

  /* ================================================================ */
  /* SUBJECT BLOCK handlers                                             */
  /* ================================================================ */

  const updateBlock = (id: number, patch: Partial<SubjectBlock>) =>
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));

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
        const classIds = on
          ? b.classIds.filter((c) => c !== classId)
          : [...b.classIds, classId].sort((x, y) => order(x) - order(y));
        return { ...b, classIds };
      })
    );

  /* ================================================================ */
  /* CLASS TIME handlers                                                */
  /* ================================================================ */

  const handleAddTimeRow = () => {
    if (!newRowTime) { setSlotError("Pick a time first"); return; }
    if (timeRows.some((r) => r.time === newRowTime)) { setSlotError("This time is already in the list"); return; }
    const mins = toMinutes(newRowTime);
    const overlap = timeRows.find((r) => Math.abs(toMinutes(r.time) - mins) < 60);
    if (overlap) {
      setSlotError(`Overlaps with ${formatTimeAMPM(overlap.time)} — slots must be 1 hr apart`);
      return;
    }
    setSlotError("");
    setTimeRows((prev) => [...prev, { time: newRowTime, days: {} }].sort((a, b) => toMinutes(a.time) - toMinutes(b.time)));
    setNewRowTime("");
    setNewRowTimeKey((k) => k + 1);
  };

  const handleRemoveTimeRow = (time: string) => {
    setTimeRows((prev) => prev.filter((r) => r.time !== time));
  };

  /** Hourly class times from "from" up to the last class that ends by "to" (11 AM–6 PM → 11, 12, …, 5 PM) */
  const handleAddRange = () => {
    if (!rangeFrom || !rangeTo) { setSlotError("Pick both a start and an end time"); return; }
    const start = toMinutes(rangeFrom);
    const end = toMinutes(rangeTo);
    if (end - start < 60) { setSlotError("The end time must be at least 1 hour after the start"); return; }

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
  /* CHAPTER handlers                                                   */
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

  /** Create: remove from the list. Edit: block the saved chapter slot. */
  const handleBlockChapterSlot = async (cs: ChapterSlotState) => {
    if (mode === "edit" && facultyId && cs.chapter) {
      try {
        setChapterWorking(true);
        await setFacultyChapterSlotAvailability(facultyId, cs.chapter, false);
        setChapterSlots((prev) => prev.map((c) => (c.chapter === cs.chapter ? { ...c, isAvailable: false } : c)));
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

  const handleUnblockChapterSlot = async (cs: ChapterSlotState) => {
    if (!facultyId || !cs.chapter) return;
    try {
      setChapterWorking(true);
      await setFacultyChapterSlotAvailability(facultyId, cs.chapter, true);
      setChapterSlots((prev) => prev.map((c) => (c.chapter === cs.chapter ? { ...c, isAvailable: true } : c)));
      toast.success("Chapter slot unblocked");
    } catch (err) {
      handleApiError(err);
    } finally {
      setChapterWorking(false);
    }
  };

  /* ================================================================ */
  /* PHOTO handlers                                                     */
  /* ================================================================ */

  const setImage = (file: File | null, url: string | null) => {
    clearFieldError("image");
    setImageFile(file);
    setImageUrl(url);
  };

  const setImageError = (message: string) => setErrors((prev) => ({ ...prev, image: message }));

  /* ================================================================ */
  /* CONTACT handlers (public sign-up)                                 */
  /* ================================================================ */

  const setContactPhone = (phone: string) => {
    setContactPhoneState(phone);
    setPhoneVerified(false); // a new number needs its own code
    clearFieldError("contactPhone");
    clearFieldError("contactVerify");
  };

  /* ================================================================ */
  /* BUILD PAYLOAD (validate, upload photo, shape the data)             */
  /* ================================================================ */

  /**
   * Validates the whole form. If something is wrong, shows it and jumps to that step (returns null).
   * Otherwise uploads a new photo and returns the payload both the admin and the public form send.
   */
  const buildPayload = async (): Promise<FacultySubmitPayload | null> => {
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      toast.error("Please check highlighted fields");
      const first = flow.findIndex((k) => STEP_META[k].fields.some((f) => errs[f]));
      if (first >= 0) goToStep(first);
      return null;
    }

    let finalImage = imagePayload;
    if (imageFile) {
      try {
        setUploading(true);
        finalImage = await uploadToCloudinary({
          file: imageFile,
          uploadPreset: "faculties",
          cloudName: import.meta.env.VITE_CLOUDINARY_NAME,
        });
      } catch {
        toast.error("Photo upload failed. Please try again.");
        return null;
      } finally {
        setUploading(false);
      }
    }

    const allSelected = new Set(subjectGroups.flatMap((g) => g.selected));
    const payload: FacultySubmitPayload = {
      name: name.trim(),
      qualifications: qualifications.split(",").map((q) => q.trim()).filter(Boolean),
      description: description.trim(),
      demoClass: options.demoClass ? demoClass.trim() : "",
      isFeatured: options.featured ? isFeatured : false,
      subjects: subjectGroups.flatMap((g) => g.selected.map((variantId) => ({ variantId, price: g.prices[variantId] ?? 0 }))),
    };

    // Only include the image when the user picked a new file (or it is an existing one in edit)
    if (finalImage && (imageFile || mode === "edit")) payload.image = finalImage;

    if (options.contact) {
      payload.contactEmail = contactEmail.trim().toLowerCase();
      payload.contactPhone = contactPhone;
    }

    if (mode === "create") {
      payload.subjectSlots = buildSubjectSlots(allSelected);
      if (options.chapters) payload.chapterSlots = chapterSlots.map((c) => ({ chapter: c.chapter }));
    } else {
      // Edit: slots/chapters are managed by their own APIs; only new subjects need class times
      if (newVariantIds.size > 0) payload.subjectSlots = buildSubjectSlots(newVariantIds);
    }
    return payload;
  };

  /* ================================================================ */
  /* EDIT summary: what differs from the saved faculty                  */
  /* ================================================================ */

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

  return {
    // context
    mode,
    options,
    syllabuses,
    classes,
    errors,
    clearFieldError,
    setErrors,
    // wizard
    flow,
    step,
    stepKey,
    lastStep,
    stepNo,
    goToStep,
    goToStepKey,
    goNext,
    goBack,
    goToStepChecked,
    uploading,
    buildPayload,
    // profile
    name, setName,
    qualifications, setQualifications,
    description, setDescription,
    demoClass, setDemoClass,
    isFeatured, setIsFeatured,
    // contact
    contactEmail, setContactEmail,
    contactPhone, setContactPhone,
    phoneVerified, setPhoneVerified,
    // photo
    imageUrl,
    setImage,
    setImageError,
    // subjects
    blocks,
    addBlock,
    removeBlock,
    updateBlock,
    setBlockSyllabus,
    setBlockSubject,
    toggleBlockClass,
    subjectsForSyllabus,
    classAvailable,
    duplicateClasses,
    isCatalogLoading,
    syllabusName,
    className,
    // class times
    timeRows,
    newRowTime, setNewRowTime,
    newRowTimeKey,
    rangeFrom, setRangeFrom,
    rangeTo, setRangeTo,
    rangeKey,
    slotError, setSlotError,
    scheduleVariantId, setScheduleVariantId,
    sameSchedule,
    scheduleKey,
    slotCount,
    newVariantIds,
    variantLabel,
    subjectGroups,
    handleAddTimeRow,
    handleRemoveTimeRow,
    handleAddRange,
    handleToggleDay,
    handleToggleRowAllDays,
    handleCopySchedule,
    handleFillAllRows,
    handleToggleColumn,
    handleSetSameSchedule,
    // chapters
    chapterSlots,
    chapterPicks, setChapterPicks,
    chapterError, setChapterError,
    chapterWorking,
    handleAddChapterSlot,
    handleBlockChapterSlot,
    handleUnblockChapterSlot,
    // edit summary
    profileChanged,
    photoChanged,
    subjectsChanged,
  };
}

export type FacultyForm = ReturnType<typeof useFacultyForm>;
