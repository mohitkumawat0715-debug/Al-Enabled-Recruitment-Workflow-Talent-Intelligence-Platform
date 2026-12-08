import { KanbanBoard } from '@/components/KanbanBoard';
import type { ApplicationSummary } from '@/types';
import { fireEvent, render, screen } from '@testing-library/react';

const mockApps: ApplicationSummary[] = [
  {
    id: 'app_1',
    role: 'Full Stack Engineer',
    location: 'Bengaluru',
    stage: 'INTERVIEW',
    appliedAt: '2026-11-20T00:00:00Z',
    createdAt: '2026-11-20T00:00:00Z',
    company: { id: 'cmp_1', name: 'Stripe' },
    _count: { tasks: 2, documents: 1, notes: 1 },
  },
];

describe('KanbanBoard', () => {
  it('renders all 5 stage columns', () => {
    render(
      <KanbanBoard
        applications={mockApps}
        onSelect={jest.fn()}
        onMoveStage={jest.fn()}
      />,
    );

    expect(screen.getByText('Applied')).toBeInTheDocument();
    expect(screen.getByText('Online Assessment')).toBeInTheDocument();
    expect(screen.getByText('Interview')).toBeInTheDocument();
    expect(screen.getByText('Offer')).toBeInTheDocument();
    expect(screen.getByText('Rejected')).toBeInTheDocument();
  });

  it('displays card details and invokes onSelect when clicked', () => {
    const onSelect = jest.fn();
    render(
      <KanbanBoard
        applications={mockApps}
        onSelect={onSelect}
        onMoveStage={jest.fn()}
      />,
    );

    expect(screen.getByText('Full Stack Engineer')).toBeInTheDocument();
    expect(screen.getByText('Stripe')).toBeInTheDocument();
    expect(screen.getByText('2 tasks')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Full Stack Engineer'));
    expect(onSelect).toHaveBeenCalledWith('app_1');
  });
});
