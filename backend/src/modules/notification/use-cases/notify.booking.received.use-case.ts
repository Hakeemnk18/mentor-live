import { inject, injectable } from "tsyringe";
import type { INotifyBookingReceivedUseCase } from "./interfaces/notify.booking.received.use-case.interface.js";
import type { NotifyBookingReceivedDto } from "../type/notification.type.js";
import type { IClassInfoService } from "../services/class.info.service.interface.js";
import type { IBookingRepository } from "../../booking/repositories/booking.repository.interface.js";
import type { IStudentRepository } from "../../student/repositories/student.repository.interface.js";
import type { INotificationService } from "../../../core/ports/notification.service.interface.js";
import { bookingReceived } from "../templates/notification.templates.js";
import { deliverAll } from "../utils/deliver.js";

/** "We got your booking request" — sent to the student right after they book. */
@injectable()
export class NotifyBookingReceivedUseCase implements INotifyBookingReceivedUseCase {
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

  async execute(dto: NotifyBookingReceivedDto): Promise<void> {
    const booking = await this._bookingRepository.findById(dto.bookingId);
    if (!booking) return;

    const [student, info, times] = await Promise.all([
      this._studentRepository.findById(booking.userId),
      booking.mode === "slot"
        ? this._classInfoService.forVariant(booking.facultyId, booking.subjectVariantId!)
        : this._classInfoService.forChapter(booking.facultyId, booking.chapterId!),
      // chapter bookings get their times only when the admin confirms them
      booking.mode === "slot" ? this._classInfoService.slotTimes(booking.slotId ?? []) : Promise.resolve([]),
    ]);
    if (!student?.phoneNumber || !info) return;

    const message = bookingReceived({
      name: student.name,
      tutorName: info.tutorName,
      topic: info.topic,
      times,
      isPool: booking.type === "pooling",
    });

    await deliverAll(this._notificationService, [
      { to: { name: student.name, phoneNumber: student.phoneNumber }, ...message },
    ]);
  }
}
