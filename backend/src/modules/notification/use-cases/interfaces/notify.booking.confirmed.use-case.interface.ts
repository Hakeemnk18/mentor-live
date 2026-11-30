import type { NotifyBookingConfirmedDto } from "../../type/notification.type.js";

export interface INotifyBookingConfirmedUseCase {
  execute(dto: NotifyBookingConfirmedDto): Promise<void>;
}
