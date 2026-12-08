import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  AuthUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TasksService } from './tasks.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post('applications/:id/tasks')
  create(
    @CurrentUser() user: AuthUser,
    @Param('id') applicationId: string,
    @Body() dto: CreateTaskDto,
  ) {
    return this.tasksService.createForApplication(user.id, applicationId, dto);
  }

  @Get('applications/:id/tasks')
  findAllByApplication(
    @CurrentUser() user: AuthUser,
    @Param('id') applicationId: string,
  ) {
    return this.tasksService.findAllForApplication(user.id, applicationId);
  }

  @Patch('tasks/:id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') taskId: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasksService.update(user.id, taskId, dto);
  }

  @Delete('tasks/:id')
  remove(@CurrentUser() user: AuthUser, @Param('id') taskId: string) {
    return this.tasksService.remove(user.id, taskId);
  }
}
