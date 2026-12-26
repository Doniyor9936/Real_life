import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { SECOND_MS } from '../../common/constants/app.constants.js';
import { telegramConfig } from '../../config/configuration.js';

const REQUEST_TIMEOUT_MS = 10 * SECOND_MS;

@Injectable()
export class TelegramApiService {
  constructor(@Inject(telegramConfig.KEY) private readonly config: ConfigType<typeof telegramConfig>) {}

  get enabled(): boolean {
    return !!this.config.token;
  }

  async send(chatId: string, text: string): Promise<void> {
    const response = await fetch(`${this.config.apiUrl}/bot${this.config.token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (response.status === HttpStatus.FORBIDDEN) return; // foydalanuvchi botni bloklagan, qayta urinish foydasiz
    if (!response.ok) throw new Error(`Telegram xatosi: HTTP ${response.status}`);
  }
}
