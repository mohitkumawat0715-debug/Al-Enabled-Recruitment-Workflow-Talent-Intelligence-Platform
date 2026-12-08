import { Injectable } from '@nestjs/common';
import { Stage } from '../../prisma/prisma.enums';
import { PrismaService } from '../../prisma/prisma.service';

export type AnalyticsRange = '7d' | '30d' | 'all';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(userId: string, range: AnalyticsRange = 'all') {
    const cutoff = this.getCutoffDate(range);

    const applications = await this.prisma.application.findMany({
      where: {
        userId,
        ...(cutoff ? { appliedAt: { gte: cutoff } } : {}),
      },
      include: {
        stageHistory: {
          orderBy: { changedAt: 'asc' },
        },
      },
      orderBy: { appliedAt: 'asc' },
    });

    const totalApplications = applications.length;

    const byStage: Record<Stage, number> = {
      APPLIED: 0,
      OA: 0,
      INTERVIEW: 0,
      OFFER: 0,
      REJECTED: 0,
    };

    let reachedOa = 0;
    let reachedInterview = 0;
    let reachedOffer = 0;

    const weeklyMap = new Map<string, number>();
    const responseDurationsDays: number[] = [];

    for (const app of applications) {
      const appStage = app.stage as Stage;
      if (byStage[appStage] !== undefined) {
        byStage[appStage]++;
      }

      // Collect all stages this application ever visited (history + current)
      const visited = new Set<Stage>([
        appStage,
        ...app.stageHistory.map((h) => h.toStage as Stage),
      ]);

      if (
        visited.has(Stage.OA) ||
        visited.has(Stage.INTERVIEW) ||
        visited.has(Stage.OFFER)
      ) {
        reachedOa++;
      }
      if (visited.has(Stage.INTERVIEW) || visited.has(Stage.OFFER)) {
        reachedInterview++;
      }
      if (visited.has(Stage.OFFER)) {
        reachedOffer++;
      }

      // Group by week start (Monday YYYY-MM-DD)
      const weekKey = this.getWeekStartIso(app.appliedAt);
      weeklyMap.set(weekKey, (weeklyMap.get(weekKey) ?? 0) + 1);

      // First stage change after APPLIED -> compute time-to-response in days
      const firstChange = app.stageHistory.find(
        (h) => h.fromStage === Stage.APPLIED && h.toStage !== Stage.APPLIED,
      );
      if (firstChange) {
        const diffMs =
          firstChange.changedAt.getTime() - app.appliedAt.getTime();
        const days = Math.max(0, diffMs / (1000 * 60 * 60 * 24));
        responseDurationsDays.push(days);
      }
    }

    const funnel = [
      { stage: Stage.APPLIED, count: totalApplications },
      { stage: Stage.OA, count: reachedOa },
      { stage: Stage.INTERVIEW, count: reachedInterview },
      { stage: Stage.OFFER, count: reachedOffer },
    ];

    const applicationsPerWeek = Array.from(weeklyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([week, count]) => ({ week, count }));

    const responseRate =
      totalApplications > 0
        ? Math.round((reachedInterview / totalApplications) * 100)
        : 0;

    const offerRate =
      totalApplications > 0
        ? Math.round((reachedOffer / totalApplications) * 100)
        : 0;

    const avgTimeToResponseDays =
      responseDurationsDays.length > 0
        ? Number(
            (
              responseDurationsDays.reduce((sum, d) => sum + d, 0) /
              responseDurationsDays.length
            ).toFixed(1),
          )
        : 0;

    const recentHistory = await this.prisma.stageHistory.findMany({
      where: {
        application: {
          userId,
          ...(cutoff ? { appliedAt: { gte: cutoff } } : {}),
        },
      },
      orderBy: { changedAt: 'desc' },
      take: 5,
      include: {
        application: {
          select: {
            id: true,
            role: true,
            company: { select: { name: true } },
          },
        },
      },
    });

    const recentActivity = recentHistory.map((item) => ({
      id: item.id,
      applicationId: item.application.id,
      company: item.application.company.name,
      role: item.application.role,
      fromStage: item.fromStage,
      toStage: item.toStage,
      reason: item.reason,
      changedAt: item.changedAt.toISOString(),
    }));

    return {
      range,
      totalApplications,
      byStage,
      funnel,
      applicationsPerWeek,
      responseRate,
      offerRate,
      avgTimeToResponseDays,
      recentActivity,
    };
  }

  private getCutoffDate(range: AnalyticsRange): Date | null {
    const now = new Date();
    if (range === '7d') {
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }
    if (range === '30d') {
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }
    return null;
  }

  private getWeekStartIso(date: Date): string {
    const d = new Date(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
    );
    const day = d.getUTCDay();
    const diff = day === 0 ? -6 : 1 - day; // Monday as week start
    d.setUTCDate(d.getUTCDate() + diff);
    return d.toISOString().split('T')[0];
  }
}
