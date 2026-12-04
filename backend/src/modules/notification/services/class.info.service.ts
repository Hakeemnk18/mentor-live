import { inject, injectable } from "tsyringe";
import type { IClassInfoService } from "./class.info.service.interface.js";
import type { ClassInfo, SlotTime } from "../type/notification.type.js";
import type { IFacultyRepository } from "../../faculty/repository/faculty.repository.interface.js";
import type { IFacultySlotRepository } from "../../faculty-slot/repository/faculty.slot.repository.interface.js";
import type { ISubjectVariantRepository } from "../../subject-variant/repositories/subject.variant.repository.interface.js";
import type { ISubjectRepository } from "../../subject/repositories/subject.repository.interface.js";
import type { IClassRepository } from "../../class/repositories/class.repository.interface.js";
import type { ISyllabusRepository } from "../../syllabus/repositories/syllabus.repository.interface.js";
import type { IChapterRepository } from "../../chapter/repositories/chapter.repository.interface.js";

@injectable()
export class ClassInfoService implements IClassInfoService {
  constructor(
    @inject("IFacultyRepository")
    private readonly _facultyRepository: IFacultyRepository,

    @inject("IFacultySlotRepository")
    private readonly _facultySlotRepository: IFacultySlotRepository,

    @inject("ISubjectVariantRepository")
    private readonly _subjectVariantRepository: ISubjectVariantRepository,

    @inject("ISubjectRepository")
    private readonly _subjectRepository: ISubjectRepository,

    @inject("IClassRepository")
    private readonly _classRepository: IClassRepository,

    @inject("ISyllabusRepository")
    private readonly _syllabusRepository: ISyllabusRepository,

    @inject("IChapterRepository")
    private readonly _chapterRepository: IChapterRepository,
  ) {}

  async forVariant(facultyId: string, variantId: string): Promise<ClassInfo | null> {
    const [faculty, variant] = await Promise.all([
      this._facultyRepository.findById(facultyId),
      this._subjectVariantRepository.findById(variantId),
    ]);
    if (!faculty || !variant) return null;

    const [subject, cls, syllabus] = await Promise.all([
      this._subjectRepository.findById(variant.subjectId),
      this._classRepository.findById(variant.classId),
      this._syllabusRepository.findById(variant.syllabusId),
    ]);

    const offering = faculty.subjectOffering.find((o) => String(o.variantId) === String(variantId));
    return {
      tutorName: faculty.name,
      topic: [subject?.name, cls?.name, syllabus?.name].filter(Boolean).join(" · "),
      price: offering?.price ?? 0,
    };
  }

  async forChapter(facultyId: string, chapterId: string): Promise<ClassInfo | null> {
    const [faculty, chapter] = await Promise.all([
      this._facultyRepository.findById(facultyId),
      this._chapterRepository.findById(chapterId),
    ]);
    if (!faculty || !chapter) return null;

    return { tutorName: faculty.name, topic: chapter.name, price: chapter.price ?? 0 };
  }

  async slotTimes(slotIds: string[]): Promise<SlotTime[]> {
    const slots = await Promise.all(slotIds.map((id) => this._facultySlotRepository.findById(id)));
    return slots.filter((s) => s !== null).map((s) => ({ day: s.day, time: s.time }));
  }
}
