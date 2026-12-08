import { Stage } from '../../../prisma/prisma.enums';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class UpdateStageDto {
  @IsEnum(Stage)
  stage: Stage;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  noteTitle?: string;
}
