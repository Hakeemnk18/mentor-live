import { inject, injectable } from "tsyringe";
import type { INotifyPoolJoinedUseCase } from "./interfaces/notify.pool.joined.use-case.interface.js";
import type { ClassInfo, NotifyPoolJoinedDto, SlotTime } from "../type/notification.type.js";
import type { IClassInfoService } from "../services/class.info.service.interface.js";
import type { IFacultyRepository } from "../../faculty/repository/faculty.repository.interface.js";
import type { IFacultySlotRepository } from "../../faculty-slot/repository/faculty.slot.repository.interface.js";
import type { IStudentRepository } from "../../student/repositories/student.repository.interface.js";
import type {
  INotificationService,
  NotificationMessage,
} from "../../../core/ports/notification.service.interface.js";
import { perStudent, poolFull, poolJoined } from "../templates/notification.templates.js";
import { deliverAll } from "../utils/deliver.js";

type PoolState = { pool: string[]; poolLimit: number; info: ClassInfo; times: SlotTime[] };

/**
 * After a student joins a pool:
 * - pool now full → everyone in it gets "pool full, final fee"
 * - otherwise     → the students already in it get "new student joined, fee dropped"
 * Only the current round of the pool is used (the pool list is cleared when a round is used).
 */
@injectable()
export class NotifyPoolJoinedUseCase implements INotifyPoolJoinedUseCase {
  constructor(
    @inject("IFacultySlotRepository")
    private readonly _facultySlotRepository: IFacultySlotRepository,

    @inject("IFacultyRepository")
    private readonly _facultyRepository: IFacultyRepository,

    @inject("IStudentRepository")
    private readonly _studentRepository: IStudentRepository,

    @inject("IClassInfoService")
    private readonly _classInfoService: IClassInfoService,

    @inject("INotificationService")
    private readonly _notificationService: INotificationService,
  ) {}

  async execute(dto: NotifyPoolJoinedDto): Promise<void> {
    const state = await this.poolState(dto);
    if (!state || !state.pool.includes(dto.newStudentId)) return;

    const { pool, poolLimit, info, times } = state;
    const count = pool.length;
    const isFull = count >= poolLimit;
    const recipientIds = isFull ? pool : pool.filter((id) => id !== dto.newStudentId);
    if (recipientIds.length === 0) return; // first student in the pool: nobody to tell yet

    const students = await Promise.all(recipientIds.map((id) => this._studentRepository.findById(id)));
    const price = perStudent(info.price, count);

    const messages: NotificationMessage[] = students
      .filter((s) => s !== null && !!s.phoneNumber)
      .map((s) => {
        const base = { name: s!.name, tutorName: info.tutorName, topic: info.topic, times };
        const message = isFull
          ? poolFull({ ...base, poolCount: count, price })
          : poolJoined({
              ...base,
              poolCount: count,
              poolLimit,
              price,
              previousPrice: perStudent(info.price, count - 1),
            });
        return { to: { name: s!.name, phoneNumber: s!.phoneNumber }, ...message };
      });

    await deliverAll(this._notificationService, messages);
  }

  private async poolState(dto: NotifyPoolJoinedDto): Promise<PoolState | null> {
    if (dto.mode === "slot") {
      const slot = await this._facultySlotRepository.findById(dto.slotId);
      if (!slot) return null;
      const info = await this._classInfoService.forVariant(slot.facultyId, slot.variantId);
      if (!info) return null;
      return { pool: slot.pool, poolLimit: slot.poolLimit, info, times: [{ day: slot.day, time: slot.time }] };
    }

    const [chapterSlot, info] = await Promise.all([
      this._facultyRepository.getChapterSlot(dto.facultyId, dto.chapterId),
      this._classInfoService.forChapter(dto.facultyId, dto.chapterId),
    ]);
    if (!chapterSlot || !info) return null;
    // chapter pools get their class times only when the admin confirms them
    return { pool: chapterSlot.pool.map(String), poolLimit: chapterSlot.poolLimit, info, times: [] };
  }
}
