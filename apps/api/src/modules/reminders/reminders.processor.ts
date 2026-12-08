import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { ReminderStatus } from '../../prisma/prisma.enums';
import { Job } from 'bullmq';
import * as fs from 'fs/promises';
import * as path from 'path';
import { PrismaService } from '../../prisma/prisma.service';
import { generateTaskIcs } from './ics.helper';
import { REMINDERS_QUEUE, TaskReminderJobData } from './reminders.constants';

@Processor(REMINDERS_QUEUE)
export class RemindersProcessor extends WorkerHost {
  private readonly logger = new Logger(RemindersProcessor.name);

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async process(job: Job<TaskReminderJobData>): Promise<{ icsPath: string }> {
    const data = job.data;
    this.logger.log(
      `Processing reminder job "${job.id}" for task "${data.title}" (${data.companyName})`,
    );

    const icsContent = generateTaskIcs({
      uid: data.icsUid,
      title: data.title,
      description: data.description,
      companyName: data.companyName,
      role: data.role,
      dueAt: new Date(data.dueAt),
    });

    const outDir = path.join(process.cwd(), 'generated-ics');
    await fs.mkdir(outDir, { recursive: true });
    const icsPath = path.join(outDir, `task-${data.taskId}.ics`);
    await fs.writeFile(icsPath, icsContent, 'utf-8');

    await this.prisma.reminder.updateMany({
      where: { id: data.reminderId, status: ReminderStatus.PENDING },
      data: { status: ReminderStatus.SENT },
    });

    this.logger.log(
      `Reminder sent & ICS generated at ${icsPath} (Reminder ID: ${data.reminderId})`,
    );

    return { icsPath };
  }
}
