import { BadRequestException, HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac, randomInt } from 'node:crypto';
import { IsNull, LessThan, MoreThan, Repository } from 'typeorm';
import { MINUTE_MS, SECOND_MS } from '../common/constants/app.constants.js';
import { MESSAGES } from '../common/constants/messages.constants.js';
import { OTP_LENGTH } from '../common/constants/validation.constants.js';
import { OtpPurpose } from '../common/enums/index.js';
import { authConfig } from '../config/configuration.js';
import { MailService } from '../notifications/channels/mail.service.js';
import { SmsService } from '../notifications/channels/sms.service.js';
import { otpMessage } from '../notifications/notification.templates.js';
import { User } from '../users/entities/user.entity.js';
import { OtpCode } from './entities/otp-code.entity.js';

@Injectable()
export class OtpService {
  constructor(
    @InjectRepository(OtpCode) private readonly codes: Repository<OtpCode>,
    private readonly mail: MailService,
    private readonly sms: SmsService,
    @Inject(authConfig.KEY) private readonly config: ConfigType<typeof authConfig>,
  ) {}

  async send(user: User, purpose: OtpPurpose): Promise<void> {
    const { otpResendSec, otpTtlMin } = this.config;
    const resendAfter = new Date(Date.now() - otpResendSec * SECOND_MS);
    if (await this.codes.existsBy({ userId: user.id, purpose, createdAt: MoreThan(resendAfter) })) {
      throw new HttpException(MESSAGES.CODE_TOO_SOON(otpResendSec), HttpStatus.TOO_MANY_REQUESTS);
    }
    const code = String(randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, '0');
    // Eski kodlar bekor bo'ladi: faqat oxirgisi ishlaydi
    await this.codes.update({ userId: user.id, purpose, usedAt: IsNull() }, { usedAt: new Date() });
    const row = await this.codes.save(
      this.codes.create({
        userId: user.id, purpose, codeHash: this.hash(user.id, code), expiresAt: new Date(Date.now() + otpTtlMin * MINUTE_MS),
      }),
    );
    const { title, body } = otpMessage(code, otpTtlMin);
    try {
      if (user.email) await this.mail.send(user.email, title, body);
      else await this.sms.send(user.phone!, body);
    } catch (error) {
      await this.codes.delete(row.id); // yuborilmagan kod qayta so'rash muddatini boshlamasin
      throw error;
    }
  }

  async consume(userId: string, purpose: OtpPurpose, code: string): Promise<void> {
    // Urinish avval atomar sanaladi, parallel so'rovlar bilan limitni aylanib bo'lmaydi
    const result = await this.codes.createQueryBuilder()
      .update()
      .set({ attempts: () => 'attempts + 1' })
      .where({
        userId, purpose, usedAt: IsNull(), expiresAt: MoreThan(new Date()), attempts: LessThan(this.config.otpMaxAttempts),
      })
      .returning(['id', 'codeHash'])
      .execute();
    const [row] = result.raw as Pick<OtpCode, 'id' | 'codeHash'>[];
    if (!row || row.codeHash !== this.hash(userId, code)) throw new BadRequestException(MESSAGES.CODE_INVALID);
    const used = await this.codes.update({ id: row.id, usedAt: IsNull() }, { usedAt: new Date() });
    if (!used.affected) throw new BadRequestException(MESSAGES.CODE_INVALID);
  }

  private hash(userId: string, code: string): string {
    return createHmac('sha256', this.config.jwtSecret).update(`${userId}:${code}`).digest('hex');
  }
}
