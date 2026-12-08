import DashboardPage from '@/app/(dashboard)/dashboard/page';
import { analyticsApi } from '@/lib/api';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

jest.mock('@/lib/api', () => ({
  analyticsApi: {
    summary: jest.fn(),
  },
}));

// ResponsiveContainer requires ResizeObserver in jsdom
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const mockSummary = {
  range: 'all',
  totalApplications: 10,
  byStage: { APPLIED: 4, OA: 2, INTERVIEW: 2, OFFER: 1, REJECTED: 1 },
  funnel: [
    { stage: 'APPLIED', count: 10 },
    { stage: 'OA', count: 5 },
    { stage: 'INTERVIEW', count: 3 },
    { stage: 'OFFER', count: 1 },
  ],
  applicationsPerWeek: [{ week: '2026-11-02', count: 4 }],
  responseRate: 30,
  offerRate: 10,
  avgTimeToResponseDays: 3.5,
  recentActivity: [],
};

describe('DashboardPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (analyticsApi.summary as jest.Mock).mockResolvedValue(mockSummary);
  });

  it('renders KPI cards from analytics summary API', async () => {
    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getAllByText('10').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('30%')).toBeInTheDocument();
      expect(screen.getByText('10%')).toBeInTheDocument();
      expect(screen.getByText('3.5d')).toBeInTheDocument();
    });
  });

  it('re-fetches analytics when switching date range filter', async () => {
    render(<DashboardPage />);

    await waitFor(() => {
      expect(analyticsApi.summary).toHaveBeenCalledWith('all');
    });

    fireEvent.click(screen.getByText('Last 7 days'));

    await waitFor(() => {
      expect(analyticsApi.summary).toHaveBeenCalledWith('7d');
    });
  });
});
