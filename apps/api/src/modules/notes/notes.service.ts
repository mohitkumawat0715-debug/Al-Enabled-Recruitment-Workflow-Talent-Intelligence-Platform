import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateNoteDto } from './dto/create-note.dto';

@Injectable()
export class NotesService {
  constructor(private readonly prisma: PrismaService) {}

  async createForApplication(
    userId: string,
    applicationId: string,
    dto: CreateNoteDto,
  ) {
    const app = await this.prisma.application.findFirst({
      where: { id: applicationId, userId },
      select: { id: true },
    });

    if (!app) {
      throw new NotFoundException('Application not found');
    }

    return this.prisma.note.create({
      data: {
        applicationId,
        title: dto.title?.trim() || 'Note',
        content: dto.content.trim(),
      },
    });
  }

  async findAllForApplication(userId: string, applicationId: string) {
    const app = await this.prisma.application.findFirst({
      where: { id: applicationId, userId },
      select: { id: true },
    });

    if (!app) {
      throw new NotFoundException('Application not found');
    }

    return this.prisma.note.findMany({
      where: { applicationId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
