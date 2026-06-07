import { render, screen, within } from '@/test/test-utils';
import userEvent from '@testing-library/user-event';
import AnalyticsPage from '../page';
import { useApiData } from '@/hooks/useApiData';
import { ApiError } from '@/lib/api-errors';
import type { AnalyticsOverview } from '@/lib/api';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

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

jest.mock('@/components/LiveCounters', () => {
  return function MockLiveCounters() {
    return <div data-testid="live-counters">Live Counters</div>;
  };
});

const mockUseApiData = useApiData as jest.MockedFunction<typeof useApiData>;

const SAMPLE_DATA: AnalyticsOverview = {
  total_scenarios: 10,
  total_runs: 50,
  total_events: 200,
  avg_events_per_run: 4,
  completed_runs: 40,
  runs_by_status: { completed: 40, running: 5, failed: 5 },
  event_type_breakdown: { military: 80, diplomatic: 60, economic: 40 },
  country_involvement: [
    { country: 'US', count: 25 },
    { country: 'RU', count: 18 },
    { country: 'CN', count: 12 },
  ],
  recent_scenarios: [
    {
      id: 'sc-1',
      prompt_text: 'Naval blockade in the eastern Mediterranean theater',
      status: 'completed',
      time_resolution: 'daily',
      world_state_snapshot: null,
      created_at: '2025-01-15T10:00:00Z',
    },
    {
      id: 'sc-2',
      prompt_text: 'A'.repeat(90),
      status: 'running',
      time_resolution: 'hourly',
      world_state_snapshot: null,
      created_at: '2025-02-01T08:30:00Z',
    },
  ],
};

function mockApiState(overrides: Partial<ReturnType<typeof useApiData<AnalyticsOverview>>> = {}) {
  mockUseApiData.mockReturnValue({
    data: SAMPLE_DATA,
    loading: false,
    error: null,
    apiError: null,
    isDemoData: false,
    refetch: jest.fn(),
    ...overrides,
  } as ReturnType<typeof useApiData<AnalyticsOverview>>);
}

describe('Analytics page', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockApiState();
  });

  it('renders analytics dashboard title and subtitle', () => {
    render(<AnalyticsPage />);
    expect(screen.getByRole('heading', { name: 'ANALYTICS DASHBOARD' })).toBeInTheDocument();
    expect(screen.getByText('SYSTEM PERFORMANCE AND SIMULATION METRICS')).toBeInTheDocument();
  });

  it('renders live counters section', () => {
    render(<AnalyticsPage />);
    expect(screen.getByTestId('live-counters')).toBeInTheDocument();
  });

  it('shows loading indicator while data is fetching', () => {
    mockApiState({ data: null, loading: true });
    render(<AnalyticsPage />);
    expect(screen.getByText('LADING_ANALYTICS_GRID...')).toBeInTheDocument();
  });

  it('shows formatted system error when fetch fails', () => {
    mockApiState({
      data: null,
      error: 'Backend unreachable',
      apiError: new ApiError('Backend unreachable', 'NETWORK', 0),
    });
    render(<AnalyticsPage />);
    expect(screen.getByText(/SYSTEM_ERROR: Backend unreachable/)).toBeInTheDocument();
  });

  it('renders summary stat cards with overview metrics', () => {
    render(<AnalyticsPage />);
    expect(screen.getByText('Scenarios')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('Simulation Runs')).toBeInTheDocument();
    expect(screen.getByText('50')).toBeInTheDocument();
    expect(screen.getByText('Events Generated')).toBeInTheDocument();
    expect(screen.getByText('200')).toBeInTheDocument();
    expect(screen.getByText('Completion Rate')).toBeInTheDocument();
    expect(screen.getByText('80%')).toBeInTheDocument();
  });

  it('shows zero percent completion when there are no runs', () => {
    mockApiState({
      data: { ...SAMPLE_DATA, total_runs: 0, completed_runs: 0 },
    });
    render(<AnalyticsPage />);
    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  it('renders event type breakdown chart labels', () => {
    render(<AnalyticsPage />);
    expect(screen.getByText('Event Type Breakdown')).toBeInTheDocument();
    expect(screen.getByText('military')).toBeInTheDocument();
    expect(screen.getByText('diplomatic')).toBeInTheDocument();
    expect(screen.getByText('economic')).toBeInTheDocument();
  });

  it('shows empty event data message when breakdown is empty', () => {
    mockApiState({
      data: { ...SAMPLE_DATA, event_type_breakdown: {} },
    });
    render(<AnalyticsPage />);
    expect(screen.getByText('No event data available')).toBeInTheDocument();
  });

  it('renders runs by status donut legend', () => {
    render(<AnalyticsPage />);
    const runsSection = screen.getByText('Runs by Status').closest('div');
    expect(runsSection).not.toBeNull();
    const legend = within(runsSection!);
    expect(legend.getByText('completed')).toBeInTheDocument();
    expect(legend.getByText('running')).toBeInTheDocument();
    expect(legend.getByText('failed')).toBeInTheDocument();
    expect(legend.getByText('40 (80%)')).toBeInTheDocument();
    expect(legend.getAllByText('5 (10%)')).toHaveLength(2);
  });

  it('shows no run data when all status counts are zero', () => {
    mockApiState({
      data: {
        ...SAMPLE_DATA,
        runs_by_status: { completed: 0, running: 0, failed: 0 },
      },
    });
    render(<AnalyticsPage />);
    expect(screen.getByText('No run data')).toBeInTheDocument();
  });

  it('renders top countries by involvement', () => {
    render(<AnalyticsPage />);
    expect(screen.getByText('Top Countries by Involvement')).toBeInTheDocument();
    expect(screen.getByText('US')).toBeInTheDocument();
    expect(screen.getByText('RU')).toBeInTheDocument();
    expect(screen.getByText('CN')).toBeInTheDocument();
  });

  it('shows empty country message when no involvement data', () => {
    mockApiState({
      data: { ...SAMPLE_DATA, country_involvement: [] },
    });
    render(<AnalyticsPage />);
    expect(screen.getByText('No country data available')).toBeInTheDocument();
  });

  it('renders recent scenarios table with status badges', () => {
    render(<AnalyticsPage />);
    expect(screen.getByText('Recent Scenarios')).toBeInTheDocument();
    expect(screen.getByText(/Naval blockade in the eastern Mediterranean/)).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Status' })).toBeInTheDocument();
    expect(screen.getAllByText('completed').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('running').length).toBeGreaterThanOrEqual(1);
  });

  it('truncates long scenario prompts in the table', () => {
    render(<AnalyticsPage />);
    expect(screen.getByText(`${'A'.repeat(80)}...`)).toBeInTheDocument();
  });

  it('shows empty scenarios message when list is empty', () => {
    mockApiState({
      data: { ...SAMPLE_DATA, recent_scenarios: [] },
    });
    render(<AnalyticsPage />);
    expect(screen.getByText('No scenarios yet')).toBeInTheDocument();
  });

  it('navigates to scenario detail when a row is clicked', async () => {
    const user = userEvent.setup();
    render(<AnalyticsPage />);

    await user.click(screen.getByText(/Naval blockade in the eastern Mediterranean/));
    expect(mockPush).toHaveBeenCalledWith('/scenario/sc-1');
  });

  it('shows demo data badge when using fallback data', () => {
    mockApiState({ isDemoData: true, apiError: new ApiError('Sign in required.', 'AUTH_REQUIRED', 401) });
    render(<AnalyticsPage />);
    expect(screen.getByRole('status')).toHaveTextContent(/DEMO DATA/);
  });
});