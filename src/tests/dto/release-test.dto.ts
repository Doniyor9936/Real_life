import { ArrayMinSize, ArrayUnique, IsArray, IsBoolean, IsEnum } from 'class-validator';
import { ReleaseItem } from '../../common/enums/index.js';

export class ReleaseTestDto {
  @IsArray() @ArrayMinSize(1) @ArrayUnique() @IsEnum(ReleaseItem, { each: true })
  items: ReleaseItem[];

  /** false — qayta yashirish */
  @IsBoolean()
  released: boolean;
}
