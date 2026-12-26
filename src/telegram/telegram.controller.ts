import { Body, Controller, Delete, Headers, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiExcludeEndpoint, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { User } from '../users/entities/user.entity.js';
import { TelegramUpdate } from './interfaces/telegram-update.interface.js';
import { TelegramService } from './telegram.service.js';

@ApiTags('Telegram')
@Controller('telegram')
export class TelegramController {
  constructor(private readonly telegramService: TelegramService) {}

  /** Botni hisobga ulash havolasi */
  @ApiBearerAuth()
  @Post('link')
  createLink(@CurrentUser() user: User) {
    return this.telegramService.createLink(user);
  }

  @ApiBearerAuth()
  @Delete('link')
  @HttpCode(HttpStatus.NO_CONTENT)
  unlink(@CurrentUser() user: User) {
    return this.telegramService.unlink(user);
  }

  @Public()
  @ApiExcludeEndpoint()
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  async webhook(@Headers('x-telegram-bot-api-secret-token') secret: string | undefined, @Body() update: TelegramUpdate) {
    this.telegramService.assertWebhookSecret(secret);
    await this.telegramService.handleUpdate(update ?? {});
    return { ok: true };
  }
}
