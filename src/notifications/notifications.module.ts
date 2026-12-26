import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QUEUES } from '../common/constants/app.constants.js';
import { MailService } from './channels/mail.service.js';
import { SmsService } from './channels/sms.service.js';
import { TelegramApiService } from './channels/telegram-api.service.js';
import { Notification } from './entities/notification.entity.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsProcessor } from './notifications.processor.js';
import { NotificationsService } from './notifications.service.js';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Notification]), BullModule.registerQueue({ name: QUEUES.NOTIFICATIONS })],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationsProcessor, MailService, SmsService, TelegramApiService],
  exports: [NotificationsService, MailService, SmsService, TelegramApiService],
})
export class NotificationsModule {}
