import { NotificationType } from '../../common/enums/index.js';

export interface NotificationMessage {
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  /** Hodisa kaliti; har bir foydalanuvchiga bir marta yuboriladi */
  dedupe?: string;
}
