import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { MESSAGES } from '../common/constants/messages.constants.js';
import { OtpPurpose, UserStatus } from '../common/enums/index.js';
import { hashPassword, verifyPassword } from '../common/utils/password.util.js';
import { GroupsService } from '../groups/groups.service.js';
import { TokenPair, TokensService } from '../tokens/tokens.service.js';
import { User } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { VerifyCodeDto } from './dto/verify-code.dto.js';
import { OtpService } from './otp.service.js';

@Injectable()
export class AuthService {
  // Mavjud bo'lmagan hisobda ham xesh tekshiriladi: javob vaqtidan hisob borligi bilinmaydi
  private readonly dummyHash = hashPassword(randomUUID());

  constructor(
    private readonly users: UsersService,
    private readonly groups: GroupsService,
    private readonly tokens: TokensService,
    private readonly otp: OtpService,
  ) {}

  async register(dto: RegisterDto) {
    const login = dto.email ?? dto.phone;
    if (!login || (dto.email && dto.phone)) throw new BadRequestException(MESSAGES.EMAIL_OR_PHONE);
    await this.groups.assertExists(dto.groupId);
    const existing = await this.users.findByLogin(login);
    if (existing && existing.status !== UserStatus.PENDING) throw new ConflictException(MESSAGES.LOGIN_TAKEN);
    const user = await this.users.savePendingStudent(existing, {
      fullName: dto.fullName,
      email: dto.email ?? null,
      phone: dto.phone ?? null,
      groupId: dto.groupId ?? null,
      passwordHash: await hashPassword(dto.password),
    });
    await this.otp.send(user, OtpPurpose.REGISTER);
    return { message: MESSAGES.CODE_SENT };
  }

  async verify(dto: VerifyCodeDto): Promise<TokenPair> {
    const user = await this.consumeCode(dto, OtpPurpose.REGISTER, UserStatus.PENDING);
    await this.users.activate(user.id);
    return this.tokens.issue(user);
  }

  resendCode(login: string) {
    return this.sendCodeIfExists(login, OtpPurpose.REGISTER, UserStatus.PENDING);
  }

  forgotPassword(login: string) {
    return this.sendCodeIfExists(login, OtpPurpose.RESET, UserStatus.ACTIVE);
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const user = await this.consumeCode(dto, OtpPurpose.RESET, UserStatus.ACTIVE);
    await this.users.setPassword(user.id, dto.password);
  }

  async login(dto: LoginDto): Promise<TokenPair> {
    const user = await this.users.findByLogin(dto.login);
    const hash = user ? await this.users.getPasswordHash(user.id) : await this.dummyHash;
    const matches = await verifyPassword(hash, dto.password);
    if (!user || !matches) throw new UnauthorizedException(MESSAGES.CREDENTIALS_INVALID);
    if (user.status === UserStatus.PENDING) throw new UnauthorizedException(MESSAGES.ACCOUNT_PENDING);
    if (user.status === UserStatus.BLOCKED) throw new UnauthorizedException(MESSAGES.ACCOUNT_BLOCKED);
    return this.tokens.issue(user);
  }

  refresh(refreshToken: string): Promise<TokenPair> {
    return this.tokens.rotate(refreshToken);
  }

  logout(refreshToken: string): Promise<void> {
    return this.tokens.revoke(refreshToken);
  }

  private async sendCodeIfExists(login: string, purpose: OtpPurpose, status: UserStatus) {
    const user = await this.users.findByLogin(login);
    if (user?.status === status) await this.otp.send(user, purpose);
    return { message: MESSAGES.CODE_SENT_IF_EXISTS };
  }

  private async consumeCode(dto: VerifyCodeDto, purpose: OtpPurpose, status: UserStatus): Promise<User> {
    const user = await this.users.findByLogin(dto.login);
    if (user?.status !== status) throw new BadRequestException(MESSAGES.CODE_INVALID);
    await this.otp.consume(user.id, purpose, dto.code);
    return user;
  }
}
