function formatIcsDateUtc(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export interface IcsEventInput {
  uid: string;
  title: string;
  description?: string | null;
  companyName: string;
  role: string;
  dueAt: Date;
}

export function generateTaskIcs(input: IcsEventInput): string {
  const now = new Date();
  const dtStart = input.dueAt;
  const dtEnd = new Date(input.dueAt.getTime() + 30 * 60 * 1000); // 30-min calendar block

  const summary = escapeIcsText(
    `[Job Tracker] ${input.title} — ${input.companyName} (${input.role})`,
  );
  const description = escapeIcsText(
    input.description?.trim() ||
      `Task due for ${input.role} at ${input.companyName}.`,
  );

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Job Application Tracker Portal//Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${input.uid}`,
    `DTSTAMP:${formatIcsDateUtc(now)}`,
    `DTSTART:${formatIcsDateUtc(dtStart)}`,
    `DTEND:${formatIcsDateUtc(dtEnd)}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Task due in 30 minutes',
    'TRIGGER:-PT30M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n') + '\r\n';
}
