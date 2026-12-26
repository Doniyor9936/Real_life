import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'node:crypto';
import { IsNull, Repository } from 'typeorm';
import { MESSAGES } from '../common/constants/messages.constants.js';
import { UserStatus } from '../common/enums/index.js';
import { authConfig } from '../config/configuration.js';
import { User } from '../users/entities/user.entity.js';
import { RefreshToken } from './entities/refresh-token.entity.js';

const REFRESH_TOKEN_BYTES = 32;
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class TokensService {
  constructor(
    @InjectRepository(RefreshToken) private readonly refreshTokens: Repository<RefreshToken>,
    private readonly jwt: JwtService,
    @Inject(authConfig.KEY) private readonly config: ConfigType<typeof authConfig>,
  ) {}

  async issue(user: User): Promise<TokenPair> {
    const refreshToken = randomBytes(REFRESH_TOKEN_BYTES).toString('base64url');
    await this.refreshTokens.insert({
      userId: user.id,
      tokenHash: sha256(refreshToken),
      expiresAt: new Date(Date.now() + this.config.refreshTtlMs),
    });
    return { accessToken: await this.jwt.signAsync({ sub: user.id, role: user.role }), refreshToken };
  }

  async rotate(token: string): Promise<TokenPair> {
    const row = await this.refreshTokens.findOne({ where: { tokenHash: sha256(token) }, relations: { user: true } });
    if (!row || row.expiresAt < new Date() || row.user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException(MESSAGES.SESSION_EXPIRED);
    }
    const revoked = await this.refreshTokens.update({ id: row.id, revokedAt: IsNull() }, { revokedAt: new Date() });
    if (!revoked.affected) {
      // Ishlatilgan token qayta keldi: o'g'irlangan bo'lishi mumkin, barcha sessiyalar yopiladi
      await this.revokeAll(row.userId);
      throw new UnauthorizedException(MESSAGES.SESSION_EXPIRED);
    }
    return this.issue(row.user);
  }

  async revoke(token: string): Promise<void> {
    await this.refreshTokens.update({ tokenHash: sha256(token), revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  async revokeAll(userId: string): Promise<void> {
    await this.refreshTokens.update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }
}
