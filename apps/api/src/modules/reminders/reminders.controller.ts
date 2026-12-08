import { Controller, Get, Param, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import {
  AuthUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RemindersService } from './reminders.service';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class RemindersController {
  constructor(private readonly remindersService: RemindersService) {}

  @Get(':id/reminder.ics')
  async downloadTaskIcs(
    @CurrentUser() user: AuthUser,
    @Param('id') taskId: string,
    @Res() res: Response,
  ) {
    const { filename, content } =
      await this.remindersService.getTaskReminderIcs(user.id, taskId);

    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(content);
  }
}
