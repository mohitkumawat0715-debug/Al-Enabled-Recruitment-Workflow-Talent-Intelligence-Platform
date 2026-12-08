export const REMINDERS_QUEUE = 'reminders';
export const TASK_REMINDER_JOB = 'send-task-reminder';

export interface TaskReminderJobData {
  reminderId: string;
  taskId: string;
  userId: string;
  applicationId: string;
  title: string;
  description?: string | null;
  companyName: string;
  role: string;
  dueAt: string; // ISO string
  icsUid: string;
}
