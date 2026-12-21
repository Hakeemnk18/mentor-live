import { inject, injectable } from "tsyringe";
import type { IFacultyRepository } from "../repository/faculty.repository.interface.js";
import type { IGetFacultyDetailsUseCase } from "./interfaces/get.faculty.details.use-case.interface.js";
import type { FeeChangeRequestView, IListFeeChangesUseCase } from "./interfaces/fee.change.use-case.interface.js";

/** Admin queue: every tutor fee change waiting for a decision, with old and new prices. */
@injectable()
export class ListFeeChangesUseCase implements IListFeeChangesUseCase {
  constructor(
    @inject("IFacultyRepository") private readonly _facultyRepository: IFacultyRepository,
    @inject("IGetFacultyDetailsUseCase") private readonly _detailsUseCase: IGetFacultyDetailsUseCase,
  ) {}

  async execute(): Promise<FeeChangeRequestView[]> {
    const pending = await this._facultyRepository.findPendingFeeChanges();
    const result: FeeChangeRequestView[] = [];

    for (const faculty of pending) {
      const details = await this._detailsUseCase.execute(faculty.id!);
      const newPrice = new Map(faculty.pendingFees!.prices.map((p) => [p.variantId, p.price]));
      result.push({
        facultyId: faculty.id!,
        name: faculty.name,
        submittedAt: faculty.pendingFees!.submittedAt.toISOString(),
        lines: details.subjectOffering
          .filter((o) => newPrice.has(o.id))
          .map((o) => ({
            variantId: o.id,
            subjectName: o.subject.name,
            className: o.class.name,
            syllabusName: o.syllabus.name,
            oldPrice: o.price,
            newPrice: newPrice.get(o.id)!,
          })),
      });
    }
    return result;
  }
}
