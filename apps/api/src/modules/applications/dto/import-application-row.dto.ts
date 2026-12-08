import { Stage } from '../../../prisma/prisma.enums';
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
} from 'class-validator';

export class ImportApplicationRowDto {
  @IsString()
  @IsNotEmpty({ message: 'Company is required' })
  company: string;

  @IsString()
  @IsNotEmpty({ message: 'Role is required' })
  role: string;

  @IsOptional()
  @IsUrl({}, { message: 'JobLink must be a valid URL' })
  jobLink?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  salary?: string;

  @IsOptional()
  @IsEnum(Stage, {
    message: 'Stage must be one of: APPLIED, OA, INTERVIEW, OFFER, REJECTED',
  })
  stage?: Stage;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsDateString({}, { message: 'AppliedDate must be a valid ISO date (YYYY-MM-DD)' })
  appliedDate?: string;
}
