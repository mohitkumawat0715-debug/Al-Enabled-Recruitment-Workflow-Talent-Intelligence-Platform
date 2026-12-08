import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  AuthUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DocumentsService } from './documents.service';
import { CreateDocumentDto } from './dto/create-document.dto';

@Controller()
@UseGuards(JwtAuthGuard)
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('applications/:id/documents')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
    }),
  )
  create(
    @CurrentUser() user: AuthUser,
    @Param('id') applicationId: string,
    @Body() dto: CreateDocumentDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.documentsService.createForApplication(
      user.id,
      applicationId,
      dto,
      file,
    );
  }

  @Get('applications/:id/documents')
  findAllByApplication(
    @CurrentUser() user: AuthUser,
    @Param('id') applicationId: string,
  ) {
    return this.documentsService.findAllForApplication(user.id, applicationId);
  }

  @Get('documents/:id/download')
  download(@CurrentUser() user: AuthUser, @Param('id') documentId: string) {
    return this.documentsService.getDownloadInfo(user.id, documentId);
  }

  @Delete('documents/:id')
  remove(@CurrentUser() user: AuthUser, @Param('id') documentId: string) {
    return this.documentsService.remove(user.id, documentId);
  }
}
