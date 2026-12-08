import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  AuthUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AnalyticsRange, AnalyticsService } from './analytics.service';

@Controller('analytics')
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('summary')
  getSummary(
    @CurrentUser() user: AuthUser,
    @Query('range') range?: string,
  ) {
    const validRange: AnalyticsRange =
      range === '7d' || range === '30d' ? range : 'all';
    return this.analyticsService.getSummary(user.id, validRange);
  }
}
