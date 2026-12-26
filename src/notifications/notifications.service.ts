import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Queue } from 'bullmq';
import { IsNull, QueryDeepPartialEntity, Repository } from 'typeorm';
import { JOB_OPTIONS, JOBS, QUEUES } from '../common/constants/app.constants.js';
import { MESSAGES } from '../common/constants/messages.constants.js';
import { toSkipTake } from '../common/dto/page-query.dto.js';
import { User } from '../users/entities/user.entity.js';
import { MailService } from './channels/mail.service.js';
import { TelegramApiService } from './channels/telegram-api.service.js';
import { NotificationQueryDto } from './dto/notification-query.dto.js';
import { Notification } from './entities/notification.entity.js';
import { NotificationMessage } from './interfaces/notification-message.interface.js';

const INSERT_BATCH = 500;

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(Notification) private readonly notifications: Repository<Notification>,
    @InjectQueue(QUEUES.NOTIFICATIONS) private readonly queue: Queue,
    private readonly mail: MailService,
    private readonly telegram: TelegramApiService,
  ) {}

  /** Xabar yuborishdagi xato asosiy amalni (masalan, testni topshirishni) buzmasligi kerak */
  async send(userIds: string[], message: NotificationMessage): Promise<void> {
    try {
      const ids = [...new Set(userIds)];
      for (let i = 0; i < ids.length; i += INSERT_BATCH) {
        this.enqueue(await this.store(ids.slice(i, i + INSERT_BATCH), message));
      }
    } catch (error) {
      this.logger.error(`Ogohlantirish yuborilmadi (${message.type}): ${(error as Error).message}`);
    }
  }

  async findAll(user: User, query: NotificationQueryDto) {
    const unreadFilter = { userId: user.id, readAt: IsNull() };
    const [items, total] = await this.notifications.findAndCount({
      where: query.unread ? unreadFilter : { userId: user.id },
      order: { createdAt: 'DESC' },
      ...toSkipTake(query),
    });
    return { items, total, unread: await this.notifications.countBy(unreadFilter) };
  }

  async markRead(user: User, id: string): Promise<void> {
    const result = await this.notifications.update({ id, userId: user.id }, { readAt: new Date() });
    if (!result.affected) throw new NotFoundException(MESSAGES.NOTIFICATION_NOT_FOUND);
  }

  async markAllRead(user: User): Promise<void> {
    await this.notifications.update({ userId: user.id, readAt: IsNull() }, { readAt: new Date() });
  }

  /** Har kanal alohida belgilanadi: qayta urinishda yuborilgani takrorlanmaydi */
  async deliver(id: string): Promise<void> {
    const notification = await this.notifications.findOne({
      where: { id },
      relations: { user: true },
      select: { user: { id: true, email: true, notifyEmail: true, notifyTelegram: true, telegramChatId: true } },
    });
    if (!notification) return;
    const { user, title, body } = notification;
    if (this.telegram.enabled && user.telegramChatId && user.notifyTelegram && !notification.telegramSentAt) {
      await this.telegram.send(user.telegramChatId, `${title}\n\n${body}`);
      await this.notifications.update(id, { telegramSentAt: new Date() });
    }
    if (this.mail.enabled && user.email && user.notifyEmail && !notification.emailSentAt) {
      await this.mail.send(user.email, title, body);
      await this.notifications.update(id, { emailSentAt: new Date() });
    }
  }

  private async store(userIds: string[], message: NotificationMessage): Promise<string[]> {
    const { dedupe, data = {}, ...content } = message;
    const rows = userIds.map((userId) => ({ ...content, data, userId, dedupeKey: dedupe ? `${dedupe}:${userId}` : null }));
    const result = await this.notifications.createQueryBuilder()
      .insert()
      .values(rows as QueryDeepPartialEntity<Notification>[])
      .orIgnore()
      .returning('id')
      .execute();
    return (result.raw as { id: string }[]).map((row) => row.id);
  }

  private enqueue(ids: string[]): void {
    if (!ids.length || (!this.mail.enabled && !this.telegram.enabled)) return;
    const jobs = ids.map((id) => ({ name: JOBS.DELIVER_NOTIFICATION, data: { id }, opts: JOB_OPTIONS }));
    this.queue.addBulk(jobs).catch((error: Error) => this.logger.error(`Navbat: ${error.message}`));
  }
}
