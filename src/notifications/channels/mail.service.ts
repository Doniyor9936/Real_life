import { Inject, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';
import { MESSAGES } from '../../common/constants/messages.constants.js';
import { appConfig, mailConfig } from '../../config/configuration.js';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transport: Transporter | null;

  constructor(
    @Inject(mailConfig.KEY) private readonly config: ConfigType<typeof mailConfig>,
    @Inject(appConfig.KEY) private readonly app: ConfigType<typeof appConfig>,
  ) {
    this.transport = config.smtpUrl ? createTransport(config.smtpUrl) : null;
  }

  get enabled(): boolean {
    return this.transport !== null;
  }

  async send(to: string, subject: string, text: string): Promise<void> {
    if (this.transport) {
      await this.transport.sendMail({ from: this.config.from, to, subject, text });
      return;
    }
    if (this.app.production) throw new ServiceUnavailableException(MESSAGES.EMAIL_NOT_CONFIGURED);
    this.logger.log(`[${to}] ${subject}: ${text}`);
  }
}
