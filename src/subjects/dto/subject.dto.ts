import { IsString, Length } from 'class-validator';
import { NAME_MAX } from '../../common/constants/validation.constants.js';
import { Trim } from '../../common/decorators/transform.decorators.js';

export class SubjectDto {
  @Trim() @IsString() @Length(1, NAME_MAX)
  name: string;
}
