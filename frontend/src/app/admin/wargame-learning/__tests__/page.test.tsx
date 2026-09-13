import React from 'react';
import { render, screen, within } from '@/test/test-utils';
import AdminWargameLearningPage from '../page';
import { useApiData } from '@/hooks/useApiData';
import type { WargameLearningAggregate } from '@/lib/wargame';

jest.mock('@/hooks/useApiData');

jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    isGuest: false,
    devGuestMode: true,
    isAuthenticated: false,
    loading: false,
    error: null,
    user: null,
  }),
}));

const mockUseApiData = useApiData as jest.MockedFunction<typeof useApiData>;

describe('AdminWargameLearningPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders aggregate learning metrics without exposing PII or individual IDs', () => {
    const mockData: WargameLearningAggregate[] = [
      {
        scenario_pack_slug: 'errant-missile',
        scenario_pack_version: 1,
        tutorial_starts: 20,
        completed_tutorials: 15,
        submitted_checks: 12,
        correct_checks: 9,
        reflections: 6,
        completion_rate: 0.75,
        learning_check_completion_rate: 0.8,
        comprehension_rate: 0.75,
        reflection_rate: 0.5,
      },
    ];

    mockUseApiData.mockReturnValue({
      data: mockData,
      loading: false,
      error: null,
      apiError: null,
      refetch: jest.fn(),
      isDemoData: false,
    });

    render(<AdminWargameLearningPage />);

    expect(screen.getByText('LEARNING OUTCOMES')).toBeInTheDocument();
    expect(screen.getByText('Tutorial Starts')).toBeInTheDocument();
    expect(screen.getByText('Completed Tutorials')).toBeInTheDocument();
    expect(screen.getByText('Comprehension Rate')).toBeInTheDocument();
    expect(screen.getAllByText('Reflection Rate').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Learning-check Completion Rate')).toBeInTheDocument();
    expect(screen.getByText(/AGGREGATE ONLY/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Zero PII · No user IDs · No session IDs · No individual responses/i),
    ).toBeInTheDocument();

    const table = screen.getByRole('table');
    const withinTable = within(table);
    expect(withinTable.getByText('errant-missile')).toBeInTheDocument();
    expect(withinTable.getByText('20')).toBeInTheDocument();
    expect(withinTable.getByText('15')).toBeInTheDocument();
    expect(withinTable.getByText('12')).toBeInTheDocument();
    expect(withinTable.getByText('9')).toBeInTheDocument();
    expect(withinTable.getByText('6')).toBeInTheDocument();
    expect(screen.getByText('Learning-check Completion Rate')).toBeInTheDocument();
    expect(withinTable.getByText('Learning-check Rate')).toBeInTheDocument();

    const eightyPercents = screen.getAllByText('80%');
    expect(eightyPercents.length).toBeGreaterThanOrEqual(2);

    const seventyFivePercents = screen.getAllByText('75%');
    expect(seventyFivePercents.length).toBeGreaterThanOrEqual(1);

    const fiftyPercents = screen.getAllByText('50%');
    expect(fiftyPercents.length).toBeGreaterThanOrEqual(1);

    // Verify forbidden individual/PII identifiers are NOT present
    expect(screen.queryByText(/user_id/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/session_id/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/selected_answer_id/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/opt_/i)).not.toBeInTheDocument();
  });

  it('renders empty state when no tutorial sessions have run', () => {
    mockUseApiData.mockReturnValue({
      data: [],
      loading: false,
      error: null,
      apiError: null,
      refetch: jest.fn(),
      isDemoData: false,
    });

    render(<AdminWargameLearningPage />);

    expect(screen.getByText('No tutorial sessions recorded yet.')).toBeInTheDocument();
  });

  it('renders error banner when API fails', () => {
    mockUseApiData.mockReturnValue({
      data: [],
      loading: false,
      error: 'Network connection failed',
      apiError: null,
      refetch: jest.fn(),
      isDemoData: false,
    });

    render(<AdminWargameLearningPage />);

    expect(screen.getByRole('alert')).toHaveTextContent(/SYSTEM_ERROR: Network connection failed/i);
  });
});
