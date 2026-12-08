import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Note, Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Stage } from '../../prisma/prisma.enums';
import { PrismaService } from '../../prisma/prisma.service';
import { AnalyzeApplicationDto } from './dto/analyze-application.dto';
import { CreateApplicationDto } from './dto/create-application.dto';
import { ImportApplicationRowDto } from './dto/import-application-row.dto';
import { QueryApplicationsDto } from './dto/query-applications.dto';
import { QuickAddDto } from './dto/quick-add.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';
import { UpdateStageDto } from './dto/update-stage.dto';
import { parseCsvToRecords, serializeToCsv } from './helpers/csv.helper';
import {
  parseFromJdText,
  parseFromJobUrl,
  QuickAddResult,
} from './helpers/quick-add.helper';

@Injectable()
export class ApplicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async create(userId: string, dto: CreateApplicationDto) {
    if (!dto.companyId && !dto.companyName) {
      throw new BadRequestException(
        'Either companyId or companyName must be provided',
      );
    }

    const companyId = await this.resolveCompanyId(
      userId,
      dto.companyId,
      dto.companyName,
      dto.location,
    );

    if (dto.contactId) {
      const contact = await this.prisma.contact.findFirst({
        where: { id: dto.contactId, userId },
      });
      if (!contact) {
        throw new NotFoundException('Contact not found');
      }
    }

    const initialStage = dto.stage ?? Stage.APPLIED;

    return this.prisma.$transaction(async (tx) => {
      const application = await tx.application.create({
        data: {
          userId,
          companyId,
          contactId: dto.contactId,
          role: dto.role.trim(),
          jobUrl: dto.jobUrl,
          location: dto.location,
          salaryRange: dto.salaryRange,
          stage: initialStage,
          jdText: dto.jdText,
          appliedAt: dto.appliedAt ? new Date(dto.appliedAt) : new Date(),
        },
        include: {
          company: true,
          contact: true,
        },
      });

      await tx.stageHistory.create({
        data: {
          applicationId: application.id,
          fromStage: null,
          toStage: initialStage,
          reason: 'Initial application created',
        },
      });

      return application;
    });
  }

  async findAllByUser(userId: string, query: QueryApplicationsDto) {
    const where: Prisma.ApplicationWhereInput = { userId };

    if (query.stage) {
      where.stage = query.stage;
    }

    if (query.companyId) {
      where.companyId = query.companyId;
    }

    if (query.company && query.company.trim().length > 0) {
      where.company = {
        name: { contains: query.company.trim() },
      };
    }

    if (query.search && query.search.trim().length > 0) {
      const term = query.search.trim();
      where.OR = [
        { role: { contains: term } },
        { location: { contains: term } },
        { company: { name: { contains: term } } },
      ];
    }

    return this.prisma.application.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        company: {
          select: { id: true, name: true, website: true, location: true },
        },
        contact: {
          select: { id: true, name: true, role: true, email: true },
        },
        stageHistory: {
          orderBy: { changedAt: 'desc' },
          take: 5,
        },
        _count: {
          select: { tasks: true, documents: true, notes: true },
        },
      },
    });
  }

  async findOneByUser(userId: string, applicationId: string) {
    const application = await this.prisma.application.findFirst({
      where: { id: applicationId, userId },
      include: {
        company: true,
        contact: true,
        tasks: { orderBy: [{ isCompleted: 'asc' }, { dueAt: 'asc' }] },
        documents: { orderBy: { createdAt: 'desc' } },
        notes: { orderBy: { createdAt: 'desc' } },
        stageHistory: { orderBy: { changedAt: 'desc' } },
        reminders: { orderBy: { remindAt: 'asc' } },
      },
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    return {
      ...application,
      extractedKeywords: this.parseJsonArray(application.extractedKeywords),
      extractedSkills: this.parseJsonArray(application.extractedSkills),
      missingSkills: this.parseJsonArray(application.missingSkills),
    };
  }

  async update(
    userId: string,
    applicationId: string,
    dto: UpdateApplicationDto,
  ) {
    const existing = await this.prisma.application.findFirst({
      where: { id: applicationId, userId },
    });

    if (!existing) {
      throw new NotFoundException('Application not found');
    }

    let companyId: string | undefined;
    if (dto.companyId || dto.companyName) {
      companyId = await this.resolveCompanyId(
        userId,
        dto.companyId,
        dto.companyName,
        dto.location,
      );
    }

    if (dto.contactId) {
      const contact = await this.prisma.contact.findFirst({
        where: { id: dto.contactId, userId },
      });
      if (!contact) {
        throw new NotFoundException('Contact not found');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.application.update({
        where: { id: applicationId },
        data: {
          ...(companyId ? { companyId } : {}),
          ...(dto.contactId !== undefined ? { contactId: dto.contactId } : {}),
          ...(dto.role !== undefined ? { role: dto.role.trim() } : {}),
          ...(dto.jobUrl !== undefined ? { jobUrl: dto.jobUrl } : {}),
          ...(dto.location !== undefined ? { location: dto.location } : {}),
          ...(dto.salaryRange !== undefined
            ? { salaryRange: dto.salaryRange }
            : {}),
          ...(dto.jdText !== undefined ? { jdText: dto.jdText } : {}),
        },
        include: {
          company: true,
          contact: true,
        },
      });

      let createdNote: Note | null = null;
      if (dto.note && dto.note.trim().length > 0) {
        createdNote = await tx.note.create({
          data: {
            applicationId,
            title: dto.noteTitle?.trim() || 'Application update note',
            content: dto.note.trim(),
          },
        });
      }

      return {
        application: updated,
        ...(createdNote ? { note: createdNote } : {}),
      };
    });
  }

  async remove(userId: string, applicationId: string) {
    const existing = await this.prisma.application.findFirst({
      where: { id: applicationId, userId },
    });

    if (!existing) {
      throw new NotFoundException('Application not found');
    }

    await this.prisma.application.delete({
      where: { id: applicationId },
    });

    return { message: 'Application deleted successfully', id: applicationId };
  }

  async updateStage(
    userId: string,
    applicationId: string,
    dto: UpdateStageDto,
  ) {
    const existing = await this.prisma.application.findFirst({
      where: { id: applicationId, userId },
    });

    if (!existing) {
      throw new NotFoundException('Application not found');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.application.update({
        where: { id: applicationId },
        data: { stage: dto.stage },
        include: {
          company: true,
          contact: true,
        },
      });

      const historyEntry = await tx.stageHistory.create({
        data: {
          applicationId,
          fromStage: existing.stage,
          toStage: dto.stage,
          reason: dto.note?.trim() || null,
        },
      });

      let createdNote: Note | null = null;
      if (dto.note && dto.note.trim().length > 0) {
        createdNote = await tx.note.create({
          data: {
            applicationId,
            title:
              dto.noteTitle?.trim() ||
              `Stage update: ${existing.stage} -> ${dto.stage}`,
            content: dto.note.trim(),
          },
        });
      }

      return {
        application: updated,
        stageHistory: historyEntry,
        note: createdNote,
      };
    });
  }

  async importApplications(
    userId: string,
    file?: Express.Multer.File,
    body?: unknown,
  ) {
    let rawRows: Record<string, unknown>[] = [];

    if (file) {
      const csvText = file.buffer.toString('utf-8');
      rawRows = parseCsvToRecords(csvText);
    } else if (Array.isArray(body)) {
      rawRows = body as Record<string, unknown>[];
    } else if (
      body &&
      typeof body === 'object' &&
      Array.isArray((body as { applications?: unknown }).applications)
    ) {
      rawRows = (body as { applications: Record<string, unknown>[] })
        .applications;
    } else {
      throw new BadRequestException(
        'Provide a CSV file (field "file") or a JSON array / { applications: [...] } payload',
      );
    }

    if (rawRows.length === 0) {
      throw new BadRequestException('No rows found to import');
    }

    const errors: Array<{ row: number; reason: string }> = [];
    let success = 0;

    for (let index = 0; index < rawRows.length; index++) {
      const rowNumber = index + 1;
      const normalized = this.normalizeImportRow(rawRows[index]);
      const dto = plainToInstance(ImportApplicationRowDto, normalized);
      const validationErrors = await validate(dto);

      if (validationErrors.length > 0) {
        const reason = validationErrors
          .flatMap((err) => Object.values(err.constraints ?? {}))
          .join('; ');
        errors.push({ row: rowNumber, reason });
        continue;
      }

      try {
        const companyId = await this.resolveCompanyId(
          userId,
          undefined,
          dto.company,
          dto.location,
        );
        const stage = dto.stage ?? Stage.APPLIED;

        await this.prisma.$transaction(async (tx) => {
          const application = await tx.application.create({
            data: {
              userId,
              companyId,
              role: dto.role.trim(),
              jobUrl: dto.jobLink,
              location: dto.location,
              salaryRange: dto.salary,
              stage,
              appliedAt: dto.appliedDate ? new Date(dto.appliedDate) : new Date(),
            },
          });

          await tx.stageHistory.create({
            data: {
              applicationId: application.id,
              fromStage: null,
              toStage: stage,
              reason: 'Imported via bulk import',
            },
          });

          if (dto.notes && dto.notes.trim().length > 0) {
            await tx.note.create({
              data: {
                applicationId: application.id,
                title: 'Imported note',
                content: dto.notes.trim(),
              },
            });
          }
        });

        success++;
      } catch (err) {
        errors.push({
          row: rowNumber,
          reason: err instanceof Error ? err.message : 'Failed to save row',
        });
      }
    }

    return {
      total: rawRows.length,
      success,
      failed: errors.length,
      errors,
    };
  }

  async quickAdd(dto: QuickAddDto): Promise<QuickAddResult> {
    if (!dto.jobUrl && !dto.jdText) {
      throw new BadRequestException(
        'Either jobUrl or jdText must be provided',
      );
    }

    const fromUrl = dto.jobUrl
      ? await parseFromJobUrl(dto.jobUrl)
      : { company: null, role: null, location: null };

    const fromJd = dto.jdText
      ? parseFromJdText(dto.jdText)
      : { company: null, role: null, location: null };

    return {
      company: fromJd.company || fromUrl.company,
      role: fromJd.role || fromUrl.role,
      location: fromJd.location || fromUrl.location,
      jobLink: dto.jobUrl || null,
      jdText: dto.jdText || null,
    };
  }

  async exportApplicationsCsv(userId: string): Promise<string> {
    const applications = await this.prisma.application.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        company: { select: { name: true } },
        notes: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });

    const headers = [
      'Company',
      'Role',
      'JobLink',
      'Location',
      'Salary',
      'Stage',
      'Notes',
      'AppliedDate',
    ];

    const rows = applications.map((app) => [
      app.company.name,
      app.role,
      app.jobUrl ?? '',
      app.location ?? '',
      app.salaryRange ?? '',
      app.stage,
      app.notes[0]?.content ?? '',
      app.appliedAt.toISOString().split('T')[0],
    ]);

    return serializeToCsv(headers, rows);
  }

  async analyzeApplication(
    userId: string,
    applicationId: string,
    dto: AnalyzeApplicationDto,
  ) {
    const application = await this.prisma.application.findFirst({
      where: { id: applicationId, userId },
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    const jdText = dto.jdText?.trim() || application.jdText?.trim();
    if (!jdText) {
      throw new BadRequestException(
        'Provide jdText in the request body or save jdText on the application first',
      );
    }

    const nlpBaseUrl = (
      this.configService.get<string>('NLP_SERVICE_URL') ||
      'http://localhost:8000'
    ).replace(/\/$/, '');

    let nlpResult: {
      keywords: string[];
      skills: string[];
      missingSkills: string[];
      matchScore: number;
    };

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10_000);

      const response = await fetch(`${nlpBaseUrl}/extract-keywords`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jdText,
          resumeText: dto.resumeText?.trim() || undefined,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!response.ok) {
        throw new ServiceUnavailableException(
          `NLP service returned status ${response.status}`,
        );
      }

      nlpResult = await response.json();
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }
      throw new ServiceUnavailableException(
        `Could not reach NLP service at ${nlpBaseUrl}. Make sure apps/nlp is running.`,
      );
    }

    const updated = await this.prisma.application.update({
      where: { id: applicationId },
      data: {
        jdText,
        extractedKeywords: JSON.stringify(nlpResult.keywords ?? []),
        extractedSkills: JSON.stringify(nlpResult.skills ?? []),
        missingSkills: JSON.stringify(nlpResult.missingSkills ?? []),
        matchScore: nlpResult.matchScore ?? 0,
      },
      select: {
        id: true,
        role: true,
        company: { select: { name: true } },
        extractedKeywords: true,
        extractedSkills: true,
        missingSkills: true,
        matchScore: true,
        updatedAt: true,
      },
    });

    return {
      applicationId: updated.id,
      company: updated.company.name,
      role: updated.role,
      keywords: this.parseJsonArray(updated.extractedKeywords),
      skills: this.parseJsonArray(updated.extractedSkills),
      missingSkills: this.parseJsonArray(updated.missingSkills),
      matchScore: updated.matchScore,
      updatedAt: updated.updatedAt,
    };
  }

  async getApplicationAnalysis(userId: string, applicationId: string) {
    const application = await this.prisma.application.findFirst({
      where: { id: applicationId, userId },
      select: {
        id: true,
        role: true,
        company: { select: { name: true } },
        extractedKeywords: true,
        extractedSkills: true,
        missingSkills: true,
        matchScore: true,
        updatedAt: true,
      },
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    return {
      applicationId: application.id,
      company: application.company.name,
      role: application.role,
      keywords: this.parseJsonArray(application.extractedKeywords),
      skills: this.parseJsonArray(application.extractedSkills),
      missingSkills: this.parseJsonArray(application.missingSkills),
      matchScore: application.matchScore,
      updatedAt: application.updatedAt,
    };
  }

  private parseJsonArray(val: unknown): string[] {
    if (Array.isArray(val)) return val.map(String);
    if (typeof val === 'string') {
      try {
        const parsed = JSON.parse(val);
        return Array.isArray(parsed) ? parsed.map(String) : [];
      } catch {
        return [];
      }
    }
    return [];
  }

  private normalizeImportRow(
    raw: Record<string, unknown>,
  ): Record<string, string | undefined> {
    const lowerMap: Record<string, string> = {};
    for (const [key, value] of Object.entries(raw || {})) {
      if (value !== undefined && value !== null) {
        lowerMap[key.trim().toLowerCase()] = String(value).trim();
      }
    }

    const pick = (...keys: string[]) => {
      for (const key of keys) {
        const val = lowerMap[key.toLowerCase()];
        if (val !== undefined && val !== '') return val;
      }
      return undefined;
    };

    const rawStage = pick('stage');

    return {
      company: pick('company', 'companyname'),
      role: pick('role', 'position', 'title'),
      jobLink: pick('joblink', 'joburl', 'link', 'url'),
      location: pick('location'),
      salary: pick('salary', 'salaryrange'),
      stage: rawStage ? rawStage.toUpperCase() : undefined,
      notes: pick('notes', 'note'),
      appliedDate: pick('applieddate', 'appliedat', 'date'),
    };
  }

  private async resolveCompanyId(
    userId: string,
    companyId?: string,
    companyName?: string,
    location?: string,
  ): Promise<string> {
    if (companyId) {
      const company = await this.prisma.company.findFirst({
        where: { id: companyId, userId },
      });
      if (!company) {
        throw new NotFoundException('Company not found');
      }
      return company.id;
    }

    const company = await this.prisma.company.upsert({
      where: {
        userId_name: {
          userId,
          name: companyName!.trim(),
        },
      },
      update: {},
      create: {
        userId,
        name: companyName!.trim(),
        location,
      },
    });
    return company.id;
  }
}
