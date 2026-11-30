import { container } from "tsyringe";

import type { IClassInfoService } from "../modules/notification/services/class.info.service.interface.js";
import { ClassInfoService } from "../modules/notification/services/class.info.service.js";

import type { INotifyBookingReceivedUseCase } from "../modules/notification/use-cases/interfaces/notify.booking.received.use-case.interface.js";
import { NotifyBookingReceivedUseCase } from "../modules/notification/use-cases/notify.booking.received.use-case.js";

import type { INotifyPoolJoinedUseCase } from "../modules/notification/use-cases/interfaces/notify.pool.joined.use-case.interface.js";
import { NotifyPoolJoinedUseCase } from "../modules/notification/use-cases/notify.pool.joined.use-case.js";

import type { INotifyBookingConfirmedUseCase } from "../modules/notification/use-cases/interfaces/notify.booking.confirmed.use-case.interface.js";
import { NotifyBookingConfirmedUseCase } from "../modules/notification/use-cases/notify.booking.confirmed.use-case.js";

export const registerNotificationDependencies = () => {
  container.register<IClassInfoService>("IClassInfoService", {
    useClass: ClassInfoService,
  });

  container.register<INotifyBookingReceivedUseCase>("INotifyBookingReceivedUseCase", {
    useClass: NotifyBookingReceivedUseCase,
  });

  container.register<INotifyPoolJoinedUseCase>("INotifyPoolJoinedUseCase", {
    useClass: NotifyPoolJoinedUseCase,
  });

  container.register<INotifyBookingConfirmedUseCase>("INotifyBookingConfirmedUseCase", {
    useClass: NotifyBookingConfirmedUseCase,
  });
};
