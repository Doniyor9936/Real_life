import { IsEnum } from 'class-validator';
import { ViolationType } from '../../common/enums/index.js';

export class ReportViolationDto {
  @IsEnum(ViolationType)
  type: ViolationType;
}
