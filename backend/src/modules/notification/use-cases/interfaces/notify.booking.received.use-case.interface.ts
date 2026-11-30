import type { NotifyBookingReceivedDto } from "../../type/notification.type.js";

export interface INotifyBookingReceivedUseCase {
  execute(dto: NotifyBookingReceivedDto): Promise<void>;
}
