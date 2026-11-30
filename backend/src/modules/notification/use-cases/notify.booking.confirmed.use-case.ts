import { inject, injectable } from "tsyringe";
import type { INotifyBookingConfirmedUseCase } from "./interfaces/notify.booking.confirmed.use-case.interface.js";
import type { NotifyBookingConfirmedDto } from "../type/notification.type.js";
import type { IClassInfoService } from "../services/class.info.service.interface.js";
import type { IBookingRepository } from "../../booking/repositories/booking.repository.interface.js";
import type { IStudentRepository } from "../../student/repositories/student.repository.interface.js";
import type {
  INotificationService,
  NotificationMessage,
} from "../../../core/ports/notification.service.interface.js";
import type { Booking } from "../../booking/entities/booking.entity.js";
import { bookingConfirmed, perStudent } from "../templates/notification.templates.js";
import { deliverAll } from "../utils/deliver.js";

/**
 * "Your class is confirmed" — sent after the admin confirms bookings.
 * The bookings given are one class: a single one-to-one booking, or every booking of a pool
 * (so the pool's fee is shared by all of them).
 */
@injectable()
export class NotifyBookingConfirmedUseCase implements INotifyBookingConfirmedUseCase {
  constructor(
    @inject("IBookingRepository")
    private readonly _bookingRepository: IBookingRepository,

    @inject("IStudentRepository")
    private readonly _studentRepository: IStudentRepository,

    @inject("IClassInfoService")
    private readonly _classInfoService: IClassInfoService,

    @inject("INotificationService")
    private readonly _notificationService: INotificationService,
  ) {}

  async execute(dto: NotifyBookingConfirmedDto): Promise<void> {
    const bookings = (
      await Promise.all(dto.bookingIds.map((id) => this._bookingRepository.findById(id)))
    ).filter((b): b is Booking => b !== null && b.status === "confirmed");
    const first = bookings[0];
    if (!first) return;

    const [info, times] = await Promise.all([
      first.mode === "slot"
        ? this._classInfoService.forVariant(first.facultyId, first.subjectVariantId!)
        : this._classInfoService.forChapter(first.facultyId, first.chapterId!),
      this._classInfoService.slotTimes(first.slotId ?? []),
    ]);
    if (!info) return;

    const isPool = first.type === "pooling";
    const groupSize = isPool ? bookings.length : 1;
    const price = perStudent(info.price, groupSize);

    const students = await Promise.all(bookings.map((b) => this._studentRepository.findById(b.userId)));
    const messages: NotificationMessage[] = students
      .filter((s) => s !== null && !!s.phoneNumber)
      .map((s) => ({
        to: { name: s!.name, phoneNumber: s!.phoneNumber },
        ...bookingConfirmed({
          name: s!.name,
          tutorName: info.tutorName,
          topic: info.topic,
          times,
          isPool,
          groupSize,
          price,
        }),
      }));

    await deliverAll(this._notificationService, messages);
  }
}
