import { Stage } from '../../../prisma/prisma.enums';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class QueryApplicationsDto {
  @IsOptional()
  @IsEnum(Stage)
  stage?: Stage;

  @IsOptional()
  @IsString()
  companyId?: string;

  @IsOptional()
  @IsString()
  company?: string;

  @IsOptional()
  @IsString()
  search?: string;
}
