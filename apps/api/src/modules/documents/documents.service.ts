import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DocumentType } from '../../prisma/prisma.enums';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateDocumentDto } from './dto/create-document.dto';
import { StorageService } from './storage.service';

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
  ) {}

  async createForApplication(
    userId: string,
    applicationId: string,
    dto: CreateDocumentDto,
    file?: Express.Multer.File,
  ) {
    const application = await this.prisma.application.findFirst({
      where: { id: applicationId, userId },
      select: { id: true },
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    const title = dto.title?.trim() || file?.originalname?.trim();
    if (!title) {
      throw new BadRequestException(
        'Provide a file upload or a document title',
      );
    }

    const safeFileName = (file?.originalname || title)
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '_');

    let fileKey: string | null = null;
    let fileUrl = dto.fileUrl?.trim() || '';

    if (file) {
      fileKey = `documents/${userId}/${applicationId}/${Date.now()}-${safeFileName}`;
      fileUrl = await this.storageService.uploadFile(
        fileKey,
        file.buffer,
        file.mimetype || 'application/octet-stream',
      );
    } else if (!fileUrl) {
      fileUrl = `/uploads/${applicationId}/${Date.now()}-${safeFileName}`;
    }

    return this.prisma.document.create({
      data: {
        applicationId,
        type: dto.type ?? DocumentType.RESUME,
        title,
        version: dto.version?.trim() || 'v1',
        fileUrl,
        fileKey,
      },
    });
  }

  async findAllForApplication(userId: string, applicationId: string) {
    const application = await this.prisma.application.findFirst({
      where: { id: applicationId, userId },
      select: { id: true },
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    return this.prisma.document.findMany({
      where: { applicationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getDownloadInfo(userId: string, documentId: string) {
    const doc = await this.prisma.document.findFirst({
      where: {
        id: documentId,
        application: { userId },
      },
    });

    if (!doc) {
      throw new NotFoundException('Document not found');
    }

    const expiresInSeconds = 3600; // 1 hour
    const downloadUrl = doc.fileKey
      ? await this.storageService.getPresignedDownloadUrl(
          doc.fileKey,
          expiresInSeconds,
        )
      : doc.fileUrl;

    return {
      id: doc.id,
      title: doc.title,
      type: doc.type,
      version: doc.version,
      downloadUrl,
      expiresInSeconds,
    };
  }

  async remove(userId: string, documentId: string) {
    const doc = await this.prisma.document.findFirst({
      where: {
        id: documentId,
        application: { userId },
      },
      select: { id: true, fileKey: true },
    });

    if (!doc) {
      throw new NotFoundException('Document not found');
    }

    if (doc.fileKey) {
      await this.storageService.deleteFile(doc.fileKey);
    }

    await this.prisma.document.delete({ where: { id: documentId } });
    return { message: 'Document deleted successfully', id: documentId };
  }
}
