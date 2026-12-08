import { IsOptional, IsString } from 'class-validator';

export class AnalyzeApplicationDto {
  @IsOptional()
  @IsString()
  jdText?: string;

  @IsOptional()
  @IsString()
  resumeText?: string;
}
