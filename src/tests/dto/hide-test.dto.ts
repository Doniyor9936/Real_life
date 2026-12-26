import { IsBoolean } from 'class-validator';

export class HideTestDto {
  @IsBoolean()
  hidden: boolean;
}
