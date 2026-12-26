import { ArrayMinSize, ArrayUnique, IsArray, IsUUID } from 'class-validator';

export class ReorderQuestionsDto {
  /** Testning barcha savollari kerakli tartibda */
  @IsArray() @ArrayMinSize(1) @ArrayUnique() @IsUUID(undefined, { each: true })
  questionIds: string[];
}
