import { BadRequestException, ForbiddenException, Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { DataSource, MoreThan, Repository } from 'typeorm';
import { MINUTE_MS } from '../common/constants/app.constants.js';
import { MESSAGES } from '../common/constants/messages.constants.js';
import { telegramConfig } from '../config/configuration.js';
import { TelegramApiService } from '../notifications/channels/telegram-api.service.js';
import { User } from '../users/entities/user.entity.js';
import { TelegramUpdate } from './interfaces/telegram-update.interface.js';

const LINK_TOKEN_BYTES = 24;
const START_COMMAND = /^\/start ([\w-]{32})$/;
const BOT_LINK_BASE = 'https://t.me';

@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly api: TelegramApiService,
    @Inject(telegramConfig.KEY) private readonly config: ConfigType<typeof telegramConfig>,
  ) {}

  async createLink(user: User): Promise<{ url: string }> {
    if (!this.api.enabled || !this.config.username) throw new BadRequestException(MESSAGES.TELEGRAM_NOT_CONFIGURED);
    const token = randomBytes(LINK_TOKEN_BYTES).toString('base64url');
    await this.users.update(user.id, {
      telegramLinkToken: token,
      telegramLinkExpiresAt: new Date(Date.now() + this.config.linkTtlMin * MINUTE_MS),
    });
    return { url: `${BOT_LINK_BASE}/${this.config.username}?start=${token}` };
  }

  async unlink(user: User): Promise<void> {
    await this.users.update(user.id, { telegramChatId: null });
  }

  assertWebhookSecret(secret = ''): void {
    const received = Buffer.from(secret);
    const expected = Buffer.from(this.config.webhookSecret);
    if (!expected.length || received.length !== expected.length || !timingSafeEqual(received, expected)) throw new ForbiddenException();
  }

  async handleUpdate(update: TelegramUpdate): Promise<void> {
    const chat = update.message?.chat;
    const token = START_COMMAND.exec(update.message?.text ?? '')?.[1];
    if (chat?.type !== 'private' || !token) return;
    const chatId = String(chat.id);
    const linked = await this.linkChat(chatId, token);
    this.api.send(chatId, linked ? MESSAGES.TELEGRAM_LINKED : MESSAGES.TELEGRAM_LINK_EXPIRED)
      .catch((error: Error) => this.logger.warn(error.message));
  }

  private linkChat(chatId: string, token: string): Promise<boolean> {
    return this.dataSource.transaction(async (manager) => {
      const user = await manager.findOneBy(User, { telegramLinkToken: token, telegramLinkExpiresAt: MoreThan(new Date()) });
      if (!user) return false;
      await manager.update(User, { telegramChatId: chatId }, { telegramChatId: null });
      await manager.update(User, user.id, { telegramChatId: chatId, telegramLinkToken: null, telegramLinkExpiresAt: null });
      return true;
    });
  }
}
