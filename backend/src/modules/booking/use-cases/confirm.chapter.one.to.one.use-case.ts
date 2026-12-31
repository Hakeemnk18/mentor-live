import { inject, injectable } from "tsyringe";
// [CONFIRM MESSAGE OFF — client to decide] import type { INotifyBookingConfirmedUseCase } from "../../notification/use-cases/interfaces/notify.booking.confirmed.use-case.interface.js";
import { CustomError } from "../../../core/errors/custom.error.js";
import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import type { IBookingRepository } from "../repositories/booking.repository.interface.js";
import type { IConfirmChapterOneToOneBookingUseCase } from "./interfaces/confirm.chapter.one.to.one.booking.use-case.interface.js";
import type { ConfirmChapterOneToOneBookingDto } from "../dto/confirm.chapter.one.to.one.dto.js";
import type { IFacultyRepository } from "../../faculty/repository/faculty.repository.interface.js";
import type { IFacultySlotRepository } from "../../faculty-slot/repository/faculty.slot.repository.interface.js";
import mongoose from "mongoose";

@injectable()
export class ConfirmChapterOneToOneBookingUseCase
  implements IConfirmChapterOneToOneBookingUseCase {

  constructor(
    @inject("IBookingRepository")
    private readonly _bookingRepo: IBookingRepository,

    @inject("IFacultyRepository")
    private readonly _facultyRepo: IFacultyRepository,

    @inject("IFacultySlotRepository")
    private readonly _facultySlotRepo: IFacultySlotRepository,

    // [CONFIRM MESSAGE OFF — client to decide]
    // @inject("INotifyBookingConfirmedUseCase")
    // private readonly _notifyBookingConfirmed: INotifyBookingConfirmedUseCase,
  ) {}

  async execute(dto: ConfirmChapterOneToOneBookingDto): Promise<void> {
    const booking = await this._bookingRepo.findById(dto.bookingId);

    if (!booking || booking.isDeleted) {
      throw new CustomError(
        ResponseMessages.BOOKING_NOT_FOUND,
        HttpStatusCode.NOT_FOUND
      );
    }

    if (booking.type !== "oneToOne" || booking.mode !== "chapter") {
      throw new CustomError(
        ResponseMessages.INVALID_BOOKING_TYPE,
        HttpStatusCode.BAD_REQUEST
      );
    }

    if (booking.status !== "interested") {
      throw new CustomError(
        ResponseMessages.INVALID_BOOKING_STATE,
        HttpStatusCode.BAD_REQUEST
      );
    }

    if (!booking.chapterId) {
      throw new CustomError(
        ResponseMessages.BOOKING_CHAPTER_ID_INVALID,
        HttpStatusCode.BAD_REQUEST
      );
    }

    // validate chapter slot exists
    const chapterSlot = await this._facultyRepo.getChapterSlot(
      booking.facultyId,
      booking.chapterId
    );
    

    if (!chapterSlot || !chapterSlot.isAvailable) {
      throw new CustomError(
        ResponseMessages.CHAPTER_SLOT_NOT_AVAILABLE,
        HttpStatusCode.BAD_REQUEST
      );
    }

    // validate all selected slots belong to this faculty and are available
    for (const slotId of dto.slotId) {
      const slot = await this._facultySlotRepo.findById(slotId);

      if (!slot || slot.facultyId !== booking.facultyId.toString() || !slot.isAvailable) {
        throw new CustomError(
          ResponseMessages.SLOT_TIME_NOT_AVAILABLE,
          HttpStatusCode.CONFLICT
        );
      }
    }

    const session = await mongoose.startSession();
    try {
      session.startTransaction();

      // mutation: booking
      const updatedBooking = booking.confirmWithSlots(dto.slotId);
      await this._bookingRepo.save(updatedBooking, session);

      // mutation: consume slots
      const booked = [];
      for (const slotId of dto.slotId) {
        booked.push(await this._facultySlotRepo.consumeSlot(slotId, session));
      }

      // close every class of the tutor that overlaps a booked hour (after all are consumed)
      const closedIds: string[] = [];
      for (const slot of booked) {
        closedIds.push(...(await this._facultySlotRepo.closeOverlapping(slot, session)));
      }

      await this._bookingRepo.expireOtherBookingsForSlots(
        {
          facultyId: booking.facultyId,
          slotIds: [...dto.slotId, ...closedIds],
          excludeBookingIds: [booking.id!],
        },
        session,
      );

      await session.commitTransaction();
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }

    /* [CONFIRM MESSAGE OFF — client to decide] Tell the student(s) the class is confirmed.
       To switch on: uncomment this call and the import + injection above. */
    // this._notifyBookingConfirmed
    //   .execute({ bookingIds: [booking.id!] })
    //   .catch((err: unknown) => console.error("[Notification] Booking confirmed notification failed:", err));
  }
}
