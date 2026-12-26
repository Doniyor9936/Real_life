import { Inject, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { MESSAGES } from '../../common/constants/messages.constants.js';
import { appConfig } from '../../config/configuration.js';

/** SMS provayder (masalan, Eskiz yoki Playmobile) shu yerga ulanadi */
@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  constructor(@Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>) {}

  async send(to: string, text: string): Promise<void> {
    if (this.app.production) throw new ServiceUnavailableException(MESSAGES.SMS_NOT_CONFIGURED);
    this.logger.log(`[${to}] ${text}`);
  }
}
