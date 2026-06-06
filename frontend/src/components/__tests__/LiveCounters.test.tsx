import { act, render, screen, waitFor } from '@/test/test-utils';
import LiveCounters from '@/components/LiveCounters';
import { getAnalyticsLive } from '@/lib/api';
import { ApiError } from '@/lib/api-errors';

jest.mock('@/lib/api', () => ({
  getAnalyticsLive: jest.fn(),
}));

const mockGetAnalyticsLive = getAnalyticsLive as jest.MockedFunction<typeof getAnalyticsLive>;

const LIVE_DATA = {
  active_simulations: 3,
  total_simulations: 120,
  total_scenarios: 45,
  registered_users: 18,
};

describe('LiveCounters', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockGetAnalyticsLive.mockReset();
    mockGetAnalyticsLive.mockResolvedValue(LIVE_DATA);
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it('renders the live platform counters header', async () => {
    render(<LiveCounters />);
    expect(screen.getByText('Live Platform Counters')).toBeInTheDocument();
  });

  it('shows syncing status while loading', () => {
    mockGetAnalyticsLive.mockImplementation(() => new Promise(() => {}));
    render(<LiveCounters />);
    expect(screen.getByText('Syncing…')).toBeInTheDocument();
  });

  it('renders all four counter titles', async () => {
    render(<LiveCounters />);
    await waitFor(() => expect(mockGetAnalyticsLive).toHaveBeenCalled());

    expect(screen.getByText('Active Simulations')).toBeInTheDocument();
    expect(screen.getByText('Total Simulations')).toBeInTheDocument();
    expect(screen.getByText('Total Scenarios')).toBeInTheDocument();
    expect(screen.getByText('Registered Users')).toBeInTheDocument();
  });

  it('displays fetched counter values after load', async () => {
    render(<LiveCounters />);

    await waitFor(() => {
      expect(screen.getByText('3')).toBeInTheDocument();
      expect(screen.getByText('120')).toBeInTheDocument();
      expect(screen.getByText('45')).toBeInTheDocument();
      expect(screen.getByText('18')).toBeInTheDocument();
    });
  });

  it('shows updates every 10s on successful sync', async () => {
    render(<LiveCounters />);
    await waitFor(() => expect(screen.getByText('Updates every 10s')).toBeInTheDocument());
  });

  it('shows stale status when refresh fails', async () => {
    mockGetAnalyticsLive.mockRejectedValueOnce(new ApiError('offline', 'NETWORK', 0));
    render(<LiveCounters />);

    await waitFor(() => {
      expect(screen.getByText('Stale — refresh failed')).toBeInTheDocument();
    });
  });

  it('polls analytics live endpoint on interval', async () => {
    render(<LiveCounters />);
    await waitFor(() => expect(mockGetAnalyticsLive).toHaveBeenCalledTimes(1));

    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });

    await waitFor(() => expect(mockGetAnalyticsLive).toHaveBeenCalledTimes(2));
  });

  it('applies custom className to wrapper', async () => {
    const { container } = render(<LiveCounters className="test-counters" />);
    expect(container.firstChild).toHaveClass('test-counters');
  });
});