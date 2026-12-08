import { IsOptional, IsString, IsUrl } from 'class-validator';

export class QuickAddDto {
  @IsOptional()
  @IsUrl({}, { message: 'jobUrl must be a valid URL' })
  jobUrl?: string;

  @IsOptional()
  @IsString()
  jdText?: string;
}
