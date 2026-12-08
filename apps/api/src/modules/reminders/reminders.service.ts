import { InjectQueue } from '@nestjs/bullmq';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ReminderStatus } from '../../prisma/prisma.enums';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { generateTaskIcs } from './ics.helper';
import {
  REMINDERS_QUEUE,
  TASK_REMINDER_JOB,
  TaskReminderJobData,
} from './reminders.constants';

const THIRTY_MINUTES_MS = 30 * 60 * 1000;

@Injectable()
export class RemindersService {
  private readonly logger = new Logger(RemindersService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(REMINDERS_QUEUE)
    private readonly remindersQueue: Queue<TaskReminderJobData>,
  ) {}

  async scheduleTaskReminder(params: {
    userId: string;
    applicationId: string;
    taskId: string;
    title: string;
    description?: string | null;
    companyName: string;
    role: string;
    dueAt: Date;
  }) {
    const remindAt = new Date(params.dueAt.getTime() - THIRTY_MINUTES_MS);
    const delay = Math.max(0, remindAt.getTime() - Date.now());
    const icsUid = `task-${params.taskId}@jobtracker.local`;
    const bullJobId = `task-reminder-${params.taskId}`;

    // Remove existing delayed job if rescheduling the same task (skip gracefully if Redis is offline)
    try {
      const existingJob = await this.remindersQueue.getJob(bullJobId);
      if (existingJob) {
        await existingJob.remove();
      }
    } catch {
      this.logger.warn('Redis offline — skipping BullMQ job lookup');
    }

    const reminder = await this.prisma.reminder.upsert({
      where: { icsUid },
      update: {
        title: params.title,
        message:
          params.description ||
          `Reminder: "${params.title}" for ${params.companyName} (${params.role}) is due in 30 minutes.`,
        remindAt,
        status: ReminderStatus.PENDING,
        bullJobId,
      },
      create: {
        userId: params.userId,
        applicationId: params.applicationId,
        title: params.title,
        message:
          params.description ||
          `Reminder: "${params.title}" for ${params.companyName} (${params.role}) is due in 30 minutes.`,
        remindAt,
        status: ReminderStatus.PENDING,
        bullJobId,
        icsUid,
      },
    });

    try {
      await this.remindersQueue.add(
        TASK_REMINDER_JOB,
        {
          reminderId: reminder.id,
          taskId: params.taskId,
          userId: params.userId,
          applicationId: params.applicationId,
          title: params.title,
          description: params.description,
          companyName: params.companyName,
          role: params.role,
          dueAt: params.dueAt.toISOString(),
          icsUid,
        },
        {
          jobId: bullJobId,
          delay,
          attempts: 3,
          backoff: { type: 'exponential', delay: 5000 },
          removeOnComplete: false,
        },
      );

      this.logger.log(
        `Scheduled BullMQ job "${bullJobId}" (delay: ${Math.round(delay / 1000)}s, remindAt: ${remindAt.toISOString()})`,
      );
    } catch {
      this.logger.warn(
        `Redis offline — reminder saved in DB (${reminder.id}) without BullMQ queue`,
      );
    }

    return reminder;
  }

  async cancelTaskReminder(taskId: string) {
    const bullJobId = `task-reminder-${taskId}`;
    const icsUid = `task-${taskId}@jobtracker.local`;

    try {
      const existingJob = await this.remindersQueue.getJob(bullJobId);
      if (existingJob) {
        await existingJob.remove();
      }
    } catch {
      // Redis offline — still mark cancelled in DB
    }

    await this.prisma.reminder.updateMany({
      where: { icsUid, status: ReminderStatus.PENDING },
      data: { status: ReminderStatus.CANCELLED },
    });
  }

  async getTaskReminderIcs(userId: string, taskId: string) {
    const task = await this.prisma.task.findFirst({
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

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    if (!task.dueAt) {
      throw new BadRequestException(
        'This task does not have a due date set for calendar export',
      );
    }

    const icsContent = generateTaskIcs({
      uid: `task-${task.id}@jobtracker.local`,
      title: task.title,
      description: task.description,
      companyName: task.application.company.name,
      role: task.application.role,
      dueAt: task.dueAt,
    });

    return {
      filename: `task-${task.id}.ics`,
      content: icsContent,
    };
  }
}
