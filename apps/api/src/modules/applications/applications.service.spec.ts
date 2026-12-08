import { NotFoundException } from '@nestjs/common';
import { Stage } from '../../prisma/prisma.enums';
import { ApplicationsService } from './applications.service';

describe('ApplicationsService', () => {
  const mockTx = {
    application: {
      create: jest.fn(),
      update: jest.fn(),
    },
    stageHistory: {
      create: jest.fn(),
    },
    note: {
      create: jest.fn(),
    },
  };

  const mockPrisma = {
    company: {
      upsert: jest.fn(),
      findFirst: jest.fn(),
    },
    application: {
      findFirst: jest.fn(),
    },
    $transaction: jest.fn((fn) => fn(mockTx)),
  };

  const mockConfig = {
    get: jest.fn().mockReturnValue('http://localhost:8000'),
  };

  let service: ApplicationsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ApplicationsService(mockPrisma as any, mockConfig as any);
  });

  it('creates an application and logs initial StageHistory entry', async () => {
    mockPrisma.company.upsert.mockResolvedValue({ id: 'cmp_1', name: 'Stripe' });
    mockTx.application.create.mockResolvedValue({
      id: 'app_1',
      role: 'Full Stack Engineer',
      stage: Stage.APPLIED,
      company: { id: 'cmp_1', name: 'Stripe' },
    });

    const app = await service.create('usr_1', {
      companyName: 'Stripe',
      role: 'Full Stack Engineer',
    });

    expect(app.id).toBe('app_1');
    expect(mockTx.stageHistory.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        applicationId: 'app_1',
        fromStage: null,
        toStage: Stage.APPLIED,
      }),
    });
  });

  it('throws NotFoundException when application does not belong to user', async () => {
    mockPrisma.application.findFirst.mockResolvedValue(null);

    await expect(
      service.findOneByUser('usr_1', 'app_other'),
    ).rejects.toThrow(NotFoundException);
  });

  it('updates stage, writes StageHistory, and creates Note when note is provided', async () => {
    mockPrisma.application.findFirst.mockResolvedValue({
      id: 'app_1',
      userId: 'usr_1',
      stage: Stage.APPLIED,
    });
    mockTx.application.update.mockResolvedValue({
      id: 'app_1',
      stage: Stage.INTERVIEW,
    });
    mockTx.stageHistory.create.mockResolvedValue({
      id: 'hist_1',
      fromStage: Stage.APPLIED,
      toStage: Stage.INTERVIEW,
    });
    mockTx.note.create.mockResolvedValue({
      id: 'note_1',
      content: 'Cleared OA!',
    });

    const result = await service.updateStage('usr_1', 'app_1', {
      stage: Stage.INTERVIEW,
      note: 'Cleared OA!',
    });

    expect(result.application.stage).toBe(Stage.INTERVIEW);
    expect(mockTx.stageHistory.create).toHaveBeenCalledTimes(1);
    expect(mockTx.note.create).toHaveBeenCalledTimes(1);
  });
});
