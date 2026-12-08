import { Stage } from '../../prisma/prisma.enums';
import { AnalyticsService } from './analytics.service';

describe('AnalyticsService', () => {
  const mockPrisma = {
    application: {
      findMany: jest.fn(),
    },
    stageHistory: {
      findMany: jest.fn(),
    },
  };

  let service: AnalyticsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AnalyticsService(mockPrisma as any);
  });

  it('computes funnel, responseRate, offerRate, and avgTimeToResponseDays accurately', async () => {
    const day1 = new Date('2026-11-02T00:00:00Z');
    const day5 = new Date('2026-11-06T00:00:00Z'); // 4 days later

    mockPrisma.application.findMany.mockResolvedValue([
      {
        id: 'app_1',
        stage: Stage.OFFER,
        appliedAt: day1,
        stageHistory: [
          { fromStage: null, toStage: Stage.APPLIED, changedAt: day1 },
          { fromStage: Stage.APPLIED, toStage: Stage.OA, changedAt: day5 },
          { fromStage: Stage.OA, toStage: Stage.INTERVIEW, changedAt: day5 },
          { fromStage: Stage.INTERVIEW, toStage: Stage.OFFER, changedAt: day5 },
        ],
      },
      {
        id: 'app_2',
        stage: Stage.APPLIED,
        appliedAt: day1,
        stageHistory: [
          { fromStage: null, toStage: Stage.APPLIED, changedAt: day1 },
        ],
      },
    ]);
    mockPrisma.stageHistory.findMany.mockResolvedValue([]);

    const summary = await service.getSummary('usr_1', 'all');

    expect(summary.totalApplications).toBe(2);
    expect(summary.responseRate).toBe(50);
    expect(summary.offerRate).toBe(50);
    expect(summary.avgTimeToResponseDays).toBe(4);
    expect(summary.funnel).toEqual([
      { stage: Stage.APPLIED, count: 2 },
      { stage: Stage.OA, count: 1 },
      { stage: Stage.INTERVIEW, count: 1 },
      { stage: Stage.OFFER, count: 1 },
    ]);
  });

  it('returns zeroed metrics cleanly when user has no applications', async () => {
    mockPrisma.application.findMany.mockResolvedValue([]);
    mockPrisma.stageHistory.findMany.mockResolvedValue([]);

    const summary = await service.getSummary('usr_1', '7d');

    expect(summary.totalApplications).toBe(0);
    expect(summary.responseRate).toBe(0);
    expect(summary.offerRate).toBe(0);
    expect(summary.avgTimeToResponseDays).toBe(0);
    expect(summary.applicationsPerWeek).toEqual([]);
  });
});
