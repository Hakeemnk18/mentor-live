import { inject, injectable } from "tsyringe";
import type { IUserRepository } from "../../user/repositories/user.repository.interface.js";
import type { ISubjectVariantRepository } from "../../subject-variant/repositories/subject.variant.repository.interface.js";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import type { PendingProfileChange, SlotRef } from "../types/faculty.type.js";
import type { IGetFacultyDetailsUseCase } from "./interfaces/get.faculty.details.use-case.interface.js";
import type {
  IGetMyFacultyProfileUseCase,
  MyFacultyProfileView,
  MyPendingChangeView,
} from "./interfaces/get.my.faculty.profile.use-case.interface.js";
import { loadMyFaculty } from "../utils/load.my.faculty.js";
import { loadSubjectLabels } from "../utils/subject.labels.js";
import { clockOf } from "../utils/profile.change.js";

const toSlotChange = (s: SlotRef) => ({ variantId: s.variantId, day: s.day, time: clockOf(s.time) });

/** The logged-in tutor's own full profile. Admin notes and student identities are not included. */
@injectable()
export class GetMyFacultyProfileUseCase implements IGetMyFacultyProfileUseCase {
  constructor(
    @inject("IUserRepository") private readonly _userRepository: IUserRepository,
    @inject("IFacultyRepository") private readonly _facultyRepository: IFacultyRepository,
    @inject("IGetFacultyDetailsUseCase") private readonly _detailsUseCase: IGetFacultyDetailsUseCase,
    @inject("ISubjectVariantRepository") private readonly _variantRepository: ISubjectVariantRepository,
  ) {}

  async execute(userId: string): Promise<MyFacultyProfileView> {
    const faculty = await loadMyFaculty(this._userRepository, this._facultyRepository, userId);
    const details = await this._detailsUseCase.execute(faculty.id!);
    const taught = new Set(details.subjectOffering.map((o) => String(o.id)));

    return {
      id: faculty.id!,
      name: faculty.name,
      status: faculty.status,
      qualifications: faculty.qualifications,
      description: faculty.description,
      demoClass: faculty.demoClass,
      image: faculty.image ?? null,
      contactEmail: faculty.contactEmail,
      contactPhone: faculty.contactPhone,
      subjectOffering: details.subjectOffering.map((o) => ({
        id: String(o.id),
        subject: { id: String(o.subject.id), name: o.subject.name },
        class: { id: String(o.class.id), name: o.class.name },
        syllabus: { id: String(o.syllabus.id), name: o.syllabus.name },
        price: o.price,
      })),
      slots: details.slots
        .filter((s) => taught.has(s.variantId))
        .map(({ pool, ...slot }) => ({ ...slot, booked: pool.length })),
      chapterClasses: details.chapterSlots.map((c) => ({
        id: c.id,
        name: c.chapter.name,
        isAvailable: c.isAvailable,
        booked: c.pool.length,
        poolLimit: c.poolLimit,
      })),
      pendingChange: await this.describePending(faculty.pendingChange),
      changeRejectionReason: faculty.changeRejectionReason,
    };
  }

  private async describePending(change: PendingProfileChange | null): Promise<MyPendingChangeView | null> {
    if (!change) return null;
    const labels = await loadSubjectLabels(this._variantRepository, change.addedSubjects.map((s) => s.variantId));
    return {
      submittedAt: change.submittedAt.toISOString(),
      prices: change.prices.map((p) => ({ variantId: p.variantId, price: p.price })),
      // a variant deleted since the request has no label and is left out
      addedSubjects: change.addedSubjects.flatMap((s) => {
        const label = labels.get(s.variantId);
        return label ? [{ ...label, price: s.price }] : [];
      }),
      removedVariantIds: change.removedVariantIds,
      addedSlots: change.addedSlots.map(toSlotChange),
      removedSlots: change.removedSlots.map(toSlotChange),
    };
  }
}
