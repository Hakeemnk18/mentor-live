import { inject, injectable } from "tsyringe";
import type { IFacultySlotRepository } from "../../faculty-slot/repository/faculty.slot.repository.interface.js";
import type { ISubjectVariantRepository } from "../../subject-variant/repositories/subject.variant.repository.interface.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import type { Faculty } from "../entities/faculty.entity.js";
import type { SlotRef } from "../types/faculty.type.js";
import type { IListProfileChangesUseCase, ProfileChangeRequestView } from "./interfaces/profile.change.use-case.interface.js";
import { loadSubjectLabels } from "../utils/subject.labels.js";
import { clockOf } from "../utils/profile.change.js";

/** Admin queue: every tutor change waiting for a decision, grouped by subject. */
@injectable()
export class ListProfileChangesUseCase implements IListProfileChangesUseCase {
  constructor(
    @inject("IFacultyRepository") private readonly _facultyRepository: IFacultyRepository,
    @inject("ISubjectVariantRepository") private readonly _variantRepository: ISubjectVariantRepository,
    @inject("IFacultySlotRepository") private readonly _slotRepository: IFacultySlotRepository,
  ) {}

  async execute(): Promise<ProfileChangeRequestView[]> {
    const pending = await this._facultyRepository.findPendingProfileChanges();
    return Promise.all(pending.map((faculty) => this.describe(faculty)));
  }

  private async describe(faculty: Faculty): Promise<ProfileChangeRequestView> {
    const change = faculty.pendingChange!;
    const live = new Map(faculty.subjectOffering.map((s) => [s.variantId, s.price]));
    const fees = new Map([...change.prices, ...change.addedSubjects].map((s) => [s.variantId, s.price]));
    const removed = new Set(change.removedVariantIds);

    const ids = [
      ...new Set([
        ...fees.keys(),
        ...removed,
        ...change.addedSlots.map((s) => s.variantId),
        ...change.removedSlots.map((s) => s.variantId),
      ]),
    ];
    const labels = await loadSubjectLabels(this._variantRepository, ids);
    const liveSlots = await this._slotRepository.findAllByFaculty(faculty.id!);
    const timesOf = (slots: SlotRef[], variantId: string) =>
      slots.filter((s) => s.variantId === variantId).map((s) => ({ variantId, day: s.day, time: clockOf(s.time) }));

    return {
      facultyId: faculty.id!,
      name: faculty.name,
      submittedAt: change.submittedAt.toISOString(),
      lines: ids.map((variantId) => {
        const removedTimes = timesOf(change.removedSlots, variantId);
        // only a subject already taught has a week to compare with
        const current = live.has(variantId)
          ? liveSlots.filter((s) => s.variantId === variantId).map(({ day, time }) => ({ variantId, day, time }))
          : [];
        const isRemoved = (slot: { day: string; time: string }) =>
          removed.has(variantId) || removedTimes.some((r) => r.day === slot.day && r.time === slot.time);
        const label = labels.get(variantId);
        const oldPrice = live.get(variantId) ?? null;
        return {
          variantId,
          subjectName: label?.subject.name ?? "Deleted subject",
          className: label?.class.name ?? "",
          syllabusName: label?.syllabus.name ?? "",
          oldPrice,
          newPrice: removed.has(variantId) ? null : (fees.get(variantId) ?? oldPrice),
          keptSlots: current.filter((s) => !isRemoved(s)),
          addedSlots: timesOf(change.addedSlots, variantId),
          // removing a subject removes all of its times
          removedSlots: removed.has(variantId) ? current : removedTimes,
        };
      }),
    };
  }
}
