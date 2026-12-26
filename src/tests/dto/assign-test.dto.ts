import { ArrayMaxSize, ArrayUnique, IsArray, IsUUID } from 'class-validator';
import { TEST_LIMITS } from '../../common/constants/validation.constants.js';

export class AssignTestDto {
  @IsArray() @ArrayMaxSize(TEST_LIMITS.ASSIGNED_GROUPS) @ArrayUnique() @IsUUID(undefined, { each: true })
  groupIds: string[];

  @IsArray() @ArrayMaxSize(TEST_LIMITS.ASSIGNED_USERS) @ArrayUnique() @IsUUID(undefined, { each: true })
  userIds: string[];
}
