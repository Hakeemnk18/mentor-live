import type { NotifyPoolJoinedDto } from "../../type/notification.type.js";

export interface INotifyPoolJoinedUseCase {
  execute(dto: NotifyPoolJoinedDto): Promise<void>;
}
