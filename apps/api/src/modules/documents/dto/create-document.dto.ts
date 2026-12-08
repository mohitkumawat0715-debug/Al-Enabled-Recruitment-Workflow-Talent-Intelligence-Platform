import { DocumentType } from '../../../prisma/prisma.enums';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class CreateDocumentDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsEnum(DocumentType)
  type?: DocumentType;

  @IsOptional()
  @IsString()
  version?: string;

  @IsOptional()
  @IsString()
  fileUrl?: string;
}
