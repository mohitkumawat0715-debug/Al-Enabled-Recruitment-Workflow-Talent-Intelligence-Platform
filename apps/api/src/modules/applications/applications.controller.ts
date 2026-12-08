import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import {
  AuthUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApplicationsService } from './applications.service';
import { AnalyzeApplicationDto } from './dto/analyze-application.dto';
import { CreateApplicationDto } from './dto/create-application.dto';
import { QueryApplicationsDto } from './dto/query-applications.dto';
import { QuickAddDto } from './dto/quick-add.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';
import { UpdateStageDto } from './dto/update-stage.dto';

@Controller('applications')
@UseGuards(JwtAuthGuard)
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Post('import')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
    }),
  )
  importApplications(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file?: Express.Multer.File,
    @Body() body?: unknown,
  ) {
    return this.applicationsService.importApplications(user.id, file, body);
  }

  @Post('quick-add')
  quickAdd(@Body() dto: QuickAddDto) {
    return this.applicationsService.quickAdd(dto);
  }

  @Get('export')
  async exportApplications(
    @CurrentUser() user: AuthUser,
    @Query('format') format: string = 'csv',
    @Res() res: Response,
  ) {
    if (format.toLowerCase() !== 'csv') {
      throw new BadRequestException('Only format=csv is currently supported');
    }

    const csvContent = await this.applicationsService.exportApplicationsCsv(
      user.id,
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="applications-export.csv"',
    );
    return res.send(csvContent);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateApplicationDto) {
    return this.applicationsService.create(user.id, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: AuthUser,
    @Query() query: QueryApplicationsDto,
  ) {
    return this.applicationsService.findAllByUser(user.id, query);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.applicationsService.findOneByUser(user.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateApplicationDto,
  ) {
    return this.applicationsService.update(user.id, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.applicationsService.remove(user.id, id);
  }

  @Patch(':id/stage')
  updateStage(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateStageDto,
  ) {
    return this.applicationsService.updateStage(user.id, id, dto);
  }

  @Post(':id/analyze')
  analyze(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: AnalyzeApplicationDto,
  ) {
    return this.applicationsService.analyzeApplication(user.id, id, dto);
  }

  @Get(':id/analysis')
  getAnalysis(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.applicationsService.getApplicationAnalysis(user.id, id);
  }
}
