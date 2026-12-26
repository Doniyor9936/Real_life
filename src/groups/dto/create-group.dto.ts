import { IsOptional, IsString, IsUUID, Length } from 'class-validator';
import { NAME_MAX } from '../../common/constants/validation.constants.js';
import { Trim } from '../../common/decorators/transform.decorators.js';

export class CreateGroupDto {
  @Trim() @IsString() @Length(1, NAME_MAX)
  name: string;

  /** Guruh o'qituvchisi (faqat administrator belgilaydi) */
  @IsOptional() @IsUUID()
  teacherId?: string | null;
}
