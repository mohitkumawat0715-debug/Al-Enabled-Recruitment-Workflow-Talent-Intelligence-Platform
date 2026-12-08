import { Injectable, NotFoundException } from '@nestjs/common';
import { Reminder } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RemindersService } from '../reminders/reminders.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly remindersService: RemindersService,
  ) {}

  async createForApplication(
    userId: string,
    applicationId: string,
    dto: CreateTaskDto,
  ) {
    const application = await this.prisma.application.findFirst({
      where: { id: applicationId, userId },
      include: { company: true },
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    const dueAt = dto.dueAt ? new Date(dto.dueAt) : null;

    const task = await this.prisma.task.create({
      data: {
        applicationId,
        title: dto.title.trim(),
        description: dto.description?.trim(),
        priority: dto.priority,
        dueAt,
      },
    });

    let reminder: Reminder | null = null;
    if (dueAt) {
      reminder = await this.remindersService.scheduleTaskReminder({
        userId,
        applicationId,
        taskId: task.id,
        title: task.title,
        description: task.description,
        companyName: application.company.name,
        role: application.role,
        dueAt,
      });
    }

    return { task, reminder };
  }

  async findAllForApplication(userId: string, applicationId: string) {
    const application = await this.prisma.application.findFirst({
      where: { id: applicationId, userId },
      select: { id: true },
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    return this.prisma.task.findMany({
      where: { applicationId },
      orderBy: [{ isCompleted: 'asc' }, { dueAt: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async update(userId: string, taskId: string, dto: UpdateTaskDto) {
    const existing = await this.prisma.task.findFirst({
      where: {
        id: taskId,
        application: { userId },
      },
      include: {
        application: {
          include: { company: true },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException('Task not found');
    }

    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description.trim() }
          : {}),
        ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
        ...(dto.dueAt !== undefined ? { dueAt: new Date(dto.dueAt) } : {}),
        ...(dto.isCompleted !== undefined
          ? { isCompleted: dto.isCompleted }
          : {}),
      },
    });

    if (updated.isCompleted) {
      await this.remindersService.cancelTaskReminder(updated.id);
    } else if (updated.dueAt && (dto.dueAt !== undefined || dto.title !== undefined)) {
      await this.remindersService.scheduleTaskReminder({
        userId,
        applicationId: existing.applicationId,
        taskId: updated.id,
        title: updated.title,
        description: updated.description,
        companyName: existing.application.company.name,
        role: existing.application.role,
        dueAt: updated.dueAt,
      });
    }

    return updated;
  }

  async remove(userId: string, taskId: string) {
    const existing = await this.prisma.task.findFirst({
      where: {
        id: taskId,
        application: { userId },
      },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Task not found');
    }

    await this.remindersService.cancelTaskReminder(taskId);
    await this.prisma.task.delete({ where: { id: taskId } });

    return { message: 'Task deleted successfully', id: taskId };
  }
}
