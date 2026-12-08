import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  AuthUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateNoteDto } from './dto/create-note.dto';
import { NotesService } from './notes.service';

@Controller('applications/:id/notes')
@UseGuards(JwtAuthGuard)
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Param('id') applicationId: string,
    @Body() dto: CreateNoteDto,
  ) {
    return this.notesService.createForApplication(user.id, applicationId, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('id') applicationId: string,
  ) {
    return this.notesService.findAllForApplication(user.id, applicationId);
  }
}
