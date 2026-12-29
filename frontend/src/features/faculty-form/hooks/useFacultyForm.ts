import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { formatTimeAMPM } from "../../../shared/utils/time.utils";
import { WEEKDAYS, type Weekday } from "../../../shared/utils/day.utils";
import type { AsyncOption } from "../../admin/components/ui";
import { setFacultyChapterSlotAvailability, type FacultyDraftLoad } from "../../../api/faculty.api";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import { uploadToCloudinary } from "../../../shared/utils/cloudinary";
import { getApplicationUploadSignature } from "../../../api/media.api";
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
import { ALL_SUBJECTS, STEP_META, TEST_CONTACT } from "../constants"; // TEMP-TESTING: TEST_CONTACT
import { rowDays, sortDays, toHHMM, toMinutes, timeStringToISOSlot } from "../utils/schedule.utils";
import {
  blockVariantId,
  buildSubjectGroups,
  fetchSyllabusCatalog,
  makeEmptyBlock,
} from "../utils/subject.utils";
import { scheduleFromSlots, timetableSignature } from "../utils/schedule.prefill";
import {
  descriptionProblem,
  feeProblem,
  feeWrong,
  nameProblem,
  nameWrong,
  qualificationsProblem,
  qualificationsWrong,
  splitQualifications,
} from "../utils/faculty.rules";

/** Simple shape checks; the server has the full rules (zod) */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** "+91" followed by 10 digits, the format the phone code is sent to */
const PHONE_RE = /^\+91[6-9]\d{9}$/;

/** The form's own state as saved in a draft (see snapshotFormState). */
type SavedFormState = {
  name?: string;
  qualifications?: string;
  description?: string;
  demoClass?: string;
  isFeatured?: boolean;
  imagePayload?: ImagePayload | null;
  blocks?: SubjectBlock[];
  timeRows?: TimeRow[];
  sameSchedule?: boolean;
  scheduleVariantId?: string;
  chapterSlots?: ChapterSlotState[];
};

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
  /** Admin: a saved draft to continue (opens the form where it was left). */
  draft?: FacultyDraftLoad | null;
  /** Public: loads this phone's saved draft (called right after the OTP passes). */
  loadDraftForPhone?: (phone: string) => Promise<FacultyDraftLoad>;
};

/**
 * All state and rules of the faculty form, shared by the admin modal and the public sign-up.
 * Step components only read from the object this returns and call its handlers.
 */
export function useFacultyForm({
  open,
  mode,
  initialData,
  facultyId,
  syllabuses,
  classes,
  options,
  draft,
  loadDraftForPhone,
}: UseFacultyFormArgs) {
  /* ---------- Profile ---------- */
  const [name, setName] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [description, setDescription] = useState("");
  const [demoClass, setDemoClass] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);

  /* ---------- Contact (public sign-up only) ---------- */
  const [contactEmail, setContactEmail] = useState(TEST_CONTACT.email); // TEMP-TESTING: prefill
  const [contactPhone, setContactPhoneState] = useState(TEST_CONTACT.phone); // TEMP-TESTING: prefill
  /** The phone passed the code check. Changing the phone clears it. */
  const [phoneVerified, setPhoneVerified] = useState(false);
  /** Public: the email cannot change once a draft or a rejected request exists for this phone. */
  const [emailLocked, setEmailLocked] = useState(false);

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
    setContactEmail(TEST_CONTACT.email); // TEMP-TESTING: prefill
    setContactPhoneState(TEST_CONTACT.phone); // TEMP-TESTING: prefill
    setPhoneVerified(false);
    setEmailLocked(false);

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
    if (options.editSchedule) {
      const openSlots = (initialData.slots ?? []).filter((s) => s.isAvailable !== false);
      const schedule = scheduleFromSlots(openSlots, offerings.map((o) => o.id));
      setTimeRows(schedule.rows);
      setSameSchedule(schedule.sameSchedule);
    }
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
  }, [open, mode, initialData, options.editSchedule]);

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

  /** The class times step covers these subjects: all of them, or (admin edit) only the new ones */
  const needsTimes = (variantId: string) => mode === "create" || !!options.editSchedule || newVariantIds.has(variantId);

  /** A subject with a booked or blocked time already has a class, even with nothing ticked */
  const hasClosedTime = (variantId: string) =>
    (initialData?.slots ?? []).some((s) => s.variantId === variantId && s.isAvailable === false);

  const flow: StepKey[] =
    mode === "create"
      ? [
          // Public sign-up: phone code first, so the tutor is verified before filling the form
          ...(options.contact ? (["contact"] as StepKey[]) : []),
          "profile",
          "photo",
          "subjects",
          "times",
          ...(options.chapters ? (["chapters"] as StepKey[]) : []),
          "summary",
        ]
      : options.editSchedule || newVariantIds.size > 0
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

  const selectedFees = () => subjectGroups.flatMap((g) => g.selected.map((id) => g.prices[id] ?? 0));

  const validate = () => {
    const e: Record<string, string> = {};
    const nameError = options.lockName ? "" : nameProblem(name);
    if (nameError) e.name = nameError;
    const qualificationsError = qualificationsProblem(splitQualifications(qualifications));
    if (qualificationsError) e.qualifications = qualificationsError;
    const descriptionError = descriptionProblem(description);
    if (descriptionError) e.description = descriptionError;
    if (options.demoClass) {
      if (!demoClass.trim()) {
        if (!options.demoClassOptional) e.demoClass = "Demo class video link is required";
      } else {
        try { new URL(demoClass.trim()); } catch {
          e.demoClass = "Must be a valid URL (starting with https://)";
        }
      }
    }
    if (mode === "create" && !imageFile && !imagePayload) e.image = "Image is required";

    if (options.contact && mode === "create") {
      if (!EMAIL_RE.test(contactEmail.trim())) e.contactEmail = "Enter a valid email address";
      if (!PHONE_RE.test(contactPhone)) e.contactPhone = "Enter a valid 10-digit mobile number (starts with 6, 7, 8 or 9)";
      else if (options.verifyPhone && !phoneVerified) e.contactVerify = "Verify your mobile number with the OTP sent via WhatsApp";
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
      const missingPrice = subjectGroups.some((g) => g.selected.some((id) => !g.prices[id]));
      if (missingPrice) e.subjects = "Enter a fee per hour for every subject";
      else {
        const feeError = selectedFees().map(feeProblem).find(Boolean);
        if (feeError) e.subjects = feeError;
      }
    }

    const timedVariants = allSelected.filter((v) => needsTimes(v) && !hasClosedTime(v));
    if (timedVariants.length > 0) {
      if (timeRows.length === 0) {
        e.slots = "Add at least one class time";
      } else {
        // Every subject needs at least one ticked day + time
        const missing = timedVariants.filter((v) => slotCount(v) === 0);
        if (missing.length > 0) {
          e.slots = `Tick at least one day and time for every subject (missing: ${missing.map((v) => variantLabel.get(v) ?? "a subject").join(", ")})`;
        }
      }
    }
    return e;
  };

  /** Checks the current step only. Shows its errors and returns false if something is wrong. */
  const validateStep = (): boolean => {
    const errs = validate();
    const stepErrs = Object.fromEntries(Object.entries(errs).filter(([k]) => STEP_META[flow[step]].fields.includes(k)));
    if (Object.keys(stepErrs).length > 0) {
      setErrors((prev) => ({ ...prev, ...stepErrs }));
      toast.error("Please fix the highlighted fields");
      return false;
    }
    return true;
  };

  /** Next: validate, but only block on this step's fields. */
  const goNext = () => {
    if (validateStep()) goToStep(Math.min(step + 1, lastStep));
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

  /** True when the subjects do not all have the same days and times */
  const schedulesDiffer = (variantIds: string[]) => {
    const sig = (v: string) => timeRows.map((r) => rowDays(r, v).join(",")).join("|");
    return variantIds.some((v) => sig(v) !== sig(variantIds[0]));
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
    // per subject → shared: everyone gets the open subject's times (the step asks first, see schedulesDiffer)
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
          // Public sign-up has no login: its permit is tied to the verified phone.
          getPermit: options.verifyPhone ? () => getApplicationUploadSignature(contactPhone) : undefined,
        });
        // keep the uploaded photo, so a later save or retry does not upload it again
        setImagePayload(finalImage);
        setImageFile(null);
        setImageUrl(finalImage.url);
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
      qualifications: splitQualifications(qualifications),
      description: description.trim(),
      demoClass: options.demoClass ? demoClass.trim() : "",
      isFeatured: options.featured ? isFeatured : false,
      subjects: subjectGroups.flatMap((g) => g.selected.map((variantId) => ({ variantId, price: g.prices[variantId] ?? 0 }))),
    };

    // Only include the image when the user picked a new file (or it is an existing one in edit)
    if (finalImage) payload.image = finalImage;

    if (options.contact && mode === "create") {
      payload.contactEmail = contactEmail.trim().toLowerCase();
      payload.contactPhone = contactPhone;
    }

    if (mode === "create" || options.editSchedule) {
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

  /* ================================================================ */
  /* SAVE AS DRAFT and RESUME                                           */
  /* ================================================================ */

  /** The form's own state, so a draft can be reopened exactly where it was left. */
  const snapshotFormState = () => ({
    name,
    qualifications,
    description,
    demoClass,
    isFeatured,
    imagePayload,
    blocks,
    timeRows,
    sameSchedule,
    scheduleVariantId,
    chapterSlots,
  });

  /**
   * Checks before a draft is saved. Fields may be empty or unfinished, but a filled value must not be
   * wrong. A wrong value is marked on its field and its step is opened. The full rules run on Submit.
   */
  const draftCheck = (): string | null => {
    const email = contactEmail.trim();
    if (options.verifyPhone && !EMAIL_RE.test(email)) return "Enter a valid email address before saving";
    if (email && !EMAIL_RE.test(email)) return "Enter a valid email address";
    if (contactPhone && !PHONE_RE.test(contactPhone)) return "Enter a valid 10-digit mobile number";

    const wrong: Record<string, string> = {};
    const nameError = nameWrong(name);
    if (nameError) wrong.name = nameError;
    const qualificationsError = qualificationsWrong(splitQualifications(qualifications));
    if (qualificationsError) wrong.qualifications = qualificationsError;
    const feeError = selectedFees().map(feeWrong).find(Boolean);
    if (feeError) wrong.subjects = feeError;

    const first = Object.keys(wrong)[0];
    if (!first) return null;
    setErrors((prev) => ({ ...prev, ...wrong }));
    const target = flow.findIndex((k) => STEP_META[k].fields.includes(first));
    if (target >= 0) goToStep(target);
    return wrong[first];
  };

  /** The draft body: the form values, the photo (uploaded now if it is new), and the form's own state. */
  const buildDraftData = async (): Promise<Record<string, unknown>> => {
    let finalImage = imagePayload;
    if (imageFile) {
      setUploading(true);
      try {
        finalImage = await uploadToCloudinary({
          file: imageFile,
          getPermit: options.verifyPhone ? () => getApplicationUploadSignature(contactPhone) : undefined,
        });
      } finally {
        setUploading(false);
      }
      setImagePayload(finalImage);
      setImageFile(null);
      setImageUrl(finalImage.url);
    }

    return {
      name: name.trim(),
      qualifications: splitQualifications(qualifications),
      description: description.trim(),
      demoClass: options.demoClass ? demoClass.trim() : "",
      isFeatured: options.featured ? isFeatured : false,
      subjects: subjectGroups.flatMap((g) => g.selected.map((variantId) => ({ variantId, price: g.prices[variantId] ?? 0 }))),
      ...(finalImage ? { image: finalImage } : {}),
      ...(options.chapters ? { chapterSlots: chapterSlots.map((c) => ({ chapter: c.chapter })) } : {}),
      formState: snapshotFormState(),
    };
  };

  /** Restores the form from a saved draft and opens the step it was left on. */
  const applyDraft = (load: FacultyDraftLoad) => {
    const data = (load.data ?? {}) as Record<string, unknown>;

    if (load.contactEmail) setContactEmail(load.contactEmail);
    if (load.contactPhone) setContactPhoneState(load.contactPhone);

    const saved = (data.formState ?? null) as SavedFormState | null;
    if (saved) {
      setName(saved.name ?? "");
      setQualifications(saved.qualifications ?? "");
      setDescription(saved.description ?? "");
      setDemoClass(saved.demoClass ?? "");
      setIsFeatured(!!saved.isFeatured);
      setImagePayload(saved.imagePayload ?? null);
      setImageUrl(saved.imagePayload?.url ?? null);
      setImageFile(null);
      // block ids come from a counter, so restored blocks get fresh ids
      const restored: SubjectBlock[] = saved.blocks?.length ? saved.blocks : [makeEmptyBlock()];
      setBlocks(restored.map((b) => ({ ...b, id: makeEmptyBlock().id })));
      setTimeRows(saved.timeRows ?? []);
      setSameSchedule(saved.sameSchedule ?? true);
      setScheduleVariantId(saved.scheduleVariantId ?? "");
      setChapterSlots(saved.chapterSlots ?? []);
    } else {
      setName(typeof data.name === "string" ? data.name : "");
      setDescription(typeof data.description === "string" ? data.description : "");
      setDemoClass(typeof data.demoClass === "string" ? data.demoClass : "");
      setQualifications(Array.isArray(data.qualifications) ? (data.qualifications as string[]).join(", ") : "");
      setIsFeatured(!!data.isFeatured);
    }

    if (typeof load.step === "number") setStep(Math.min(load.step, lastStep));
  };

  /**
   * Public: right after the OTP passes, load this phone's saved draft and continue from it.
   * Returns a message to show, or null. A pending or approved request blocks the sign-up.
   */
  const afterPhoneVerified = async (): Promise<string | null> => {
    if (!loadDraftForPhone) return null;
    // a failed lookup must not look like a wrong code, so it is ignored here and the form continues
    const load = await loadDraftForPhone(contactPhone).catch(() => null);
    if (!load || !load.found) return null;

    if (load.status === "draft") {
      // a number verified with nothing saved yet has no form values to restore
      if (!load.data) return null;
      applyDraft(load);
      return "Continuing your saved application";
    }
    if (load.status === "rejected") {
      // the reason is shown on the contact step; the email is pre-filled and can be changed if it is free
      if (load.contactEmail) setContactEmail(load.contactEmail);
      return null;
    }
    setPhoneVerified(false);
    setErrors((prev) => ({ ...prev, contactPhone: "This mobile number already has a request. Contact us if you need help." }));
    return null;
  };

  /* Admin: open a saved draft to continue it (the form is open with draft set) */
  useEffect(() => {
    if (open && draft) applyDraft(draft);
    // applyDraft reads the latest state on each render; only the open flag and draft matter here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, draft]);

  const qualList = splitQualifications(qualifications);
  const profileChanged =
    mode === "edit" &&
    !!initialData &&
    (name.trim() !== (initialData.name ?? "") ||
      qualList.join("|") !== (initialData.qualifications ?? []).join("|") ||
      description.trim() !== (initialData.description ?? "") ||
      demoClass.trim() !== (initialData.demoClass ?? "") ||
      isFeatured !== (initialData.isFeatured ?? false));
  const photoChanged = mode === "edit" && !!imageFile;
  /** Tutor edit: a time was ticked or unticked */
  const timesChanged =
    !!options.editSchedule &&
    timetableSignature((initialData?.slots ?? []).filter((s) => s.isAvailable !== false)) !==
      timetableSignature(
        subjectGroups.flatMap((g) =>
          g.selected.flatMap((variantId) =>
            timeRows.flatMap((r) => rowDays(r, scheduleKey(variantId)).map((day) => ({ variantId, day, time: r.time })))
          )
        )
      );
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
    buildDraftData,
    draftCheck,
    validateStep,
    afterPhoneVerified,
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
    emailLocked,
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
    needsTimes,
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
    schedulesDiffer,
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
    timesChanged,
  };
}

export type FacultyForm = ReturnType<typeof useFacultyForm>;
