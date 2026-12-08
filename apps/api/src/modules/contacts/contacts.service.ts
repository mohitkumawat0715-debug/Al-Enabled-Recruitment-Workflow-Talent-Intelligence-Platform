import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateContactDto } from './dto/create-contact.dto';

@Injectable()
export class ContactsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateContactDto) {
    let companyId = dto.companyId;
    let targetAppId: string | null = null;

    if (dto.applicationId) {
      const app = await this.prisma.application.findFirst({
        where: { id: dto.applicationId, userId },
        select: { id: true, companyId: true, contactId: true },
      });
      if (!app) {
        throw new NotFoundException('Application not found');
      }
      companyId = app.companyId;
      if (!app.contactId) {
        targetAppId = app.id;
      }
    } else if (companyId) {
      const company = await this.prisma.company.findFirst({
        where: { id: companyId, userId },
        select: { id: true },
      });
      if (!company) {
        throw new NotFoundException('Company not found');
      }
    } else if (dto.companyName?.trim()) {
      const company = await this.prisma.company.upsert({
        where: {
          userId_name: {
            userId,
            name: dto.companyName.trim(),
          },
        },
        update: {},
        create: {
          userId,
          name: dto.companyName.trim(),
        },
      });
      companyId = company.id;
    } else {
      throw new BadRequestException(
        'Provide applicationId, companyId, or companyName',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const contact = await tx.contact.create({
        data: {
          userId,
          companyId: companyId!,
          name: dto.name.trim(),
          role: dto.role?.trim(),
          email: dto.email?.trim(),
          phone: dto.phone?.trim(),
          linkedinUrl: dto.linkedinUrl?.trim(),
        },
        include: {
          company: { select: { id: true, name: true } },
        },
      });

      if (targetAppId) {
        await tx.application.update({
          where: { id: targetAppId },
          data: { contactId: contact.id },
        });
      }

      return contact;
    });
  }

  async findAllForUser(userId: string) {
    return this.prisma.contact.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        company: { select: { id: true, name: true } },
      },
    });
  }

  async findAllForApplication(userId: string, applicationId: string) {
    const app = await this.prisma.application.findFirst({
      where: { id: applicationId, userId },
      select: { companyId: true },
    });

    if (!app) {
      throw new NotFoundException('Application not found');
    }

    return this.prisma.contact.findMany({
      where: {
        userId,
        companyId: app.companyId,
      },
      orderBy: { createdAt: 'desc' },
      include: {
        company: { select: { id: true, name: true } },
      },
    });
  }

  async remove(userId: string, contactId: string) {
    const existing = await this.prisma.contact.findFirst({
      where: { id: contactId, userId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Contact not found');
    }

    await this.prisma.contact.delete({ where: { id: contactId } });
    return { message: 'Contact deleted successfully', id: contactId };
  }
}
