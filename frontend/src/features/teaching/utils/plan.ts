import type { ClassTime, TeachingSubject } from "../types";
import type { NewItem } from "./pick";
import { timeKey } from "./week";

/** Step 2 of adding subjects: one week for every new subject, or a week for each */
export type Plan = {
  same: boolean;
  common: ClassTime[];
  /** variant id → week, used when `same` is off */
  each: Record<string, ClassTime[]>;
};

export const EMPTY_PLAN: Plan = { same: true, common: [], each: {} };

export const weekOf = (plan: Plan, id: string): ClassTime[] => (plan.same ? plan.common : (plan.each[id] ?? []));

export const setWeek = (plan: Plan, id: string, times: ClassTime[]): Plan =>
  plan.same ? { ...plan, common: times } : { ...plan, each: { ...plan.each, [id]: times } };

/** A week for each: every subject starts from the common week */
export const splitWeeks = (plan: Plan, items: NewItem[]): Plan => ({
  ...plan,
  same: false,
  each: Object.fromEntries(items.map((i) => [i.id, plan.common])),
});

/** One week for all: the week of the open subject is used */
export const joinWeeks = (plan: Plan, id: string): Plan => ({ same: true, common: weekOf(plan, id), each: {} });

/** Every new subject gets the week of the open one, and can still be changed after */
export const copyToAll = (plan: Plan, id: string, items: NewItem[]): Plan => ({
  ...plan,
  each: Object.fromEntries(items.map((i) => [i.id, weekOf(plan, id)])),
});

/** Forget the weeks of classes that were unpicked */
export const keepItems = (plan: Plan, items: NewItem[]): Plan => ({
  ...plan,
  each: Object.fromEntries(items.filter((i) => plan.each[i.id]).map((i) => [i.id, plan.each[i.id]])),
});

const signature = (times: ClassTime[]) => times.map(timeKey).sort().join();

/** Subjects that have the same week, together */
export const groupByWeek = (plan: Plan, items: NewItem[]) => {
  const groups = new Map<string, { items: NewItem[]; times: ClassTime[] }>();
  for (const item of items) {
    const times = weekOf(plan, item.id);
    const group = groups.get(signature(times));
    if (group) group.items.push(item);
    else groups.set(signature(times), { items: [item], times });
  }
  return [...groups.values()];
};

/** The weekly times of a current subject that can be copied */
export const openTimes = (subject: TeachingSubject): ClassTime[] =>
  subject.slots
    .filter((s) => s.tone !== "blocked" && s.tone !== "removing")
    .map(({ day, time }) => ({ day, time }));
