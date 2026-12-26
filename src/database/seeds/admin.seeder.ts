import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { Role } from '../../common/enums/index.js';
import { adminConfig } from '../../config/configuration.js';
import { UsersService } from '../../users/users.service.js';

@Injectable()
export class AdminSeeder {
  private readonly logger = new Logger(AdminSeeder.name);

  constructor(
    private readonly users: UsersService,
    @Inject(adminConfig.KEY) private readonly config: ConfigType<typeof adminConfig>,
  ) {}

  async run(): Promise<void> {
    const { email, password, fullName } = this.config;
    if (!email || !password) throw new Error('.env faylida ADMIN_EMAIL va ADMIN_PASSWORD ni kiriting');
    if (await this.users.findByLogin(email)) {
      this.logger.log('Bu email allaqachon mavjud, hech narsa o‘zgarmadi');
      return;
    }
    await this.users.create(null, { email: email.toLowerCase(), password, fullName, role: Role.ADMIN });
    this.logger.log(`Administrator yaratildi: ${email}`);
  }
}
