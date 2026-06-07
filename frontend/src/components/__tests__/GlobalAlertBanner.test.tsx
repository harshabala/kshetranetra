import { act, render, screen } from '@/test/test-utils';
import userEvent from '@testing-library/user-event';
import GlobalAlertBanner from '@/components/GlobalAlertBanner';
import type { GlobalAlert } from '@/hooks/useGlobalAlerts';

const mockUseGlobalAlerts = jest.fn();

jest.mock('@/hooks/useGlobalAlerts', () => ({
  useGlobalAlerts: () => mockUseGlobalAlerts(),
}));

function renderWithAlert(alert: GlobalAlert | null) {
  mockUseGlobalAlerts.mockReturnValue({ alerts: alert ? [alert] : [], latestAlert: alert });
  return render(<GlobalAlertBanner />);
}

describe('GlobalAlertBanner', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockUseGlobalAlerts.mockReturnValue({ alerts: [], latestAlert: null });
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it('renders nothing when there is no alert', () => {
    const { container } = renderWithAlert(null);
    expect(container.firstChild).toBeNull();
  });

  it('formats simulation_complete alerts with scenario and outcome', () => {
    renderWithAlert({
      type: 'simulation_complete',
      scenario: 'Baltic Escalation',
      outcome: 'ceasefire',
      severity: 'info',
    });

    expect(screen.getByText('simulation complete')).toBeInTheDocument();
    expect(
      screen.getByText('Simulation complete: Baltic Escalation — ceasefire')
    ).toBeInTheDocument();
  });

  it('shows generic message for non-simulation alerts', () => {
    renderWithAlert({
      type: 'system_notice',
      message: 'Maintenance window in 30 minutes',
      severity: 'warning',
    });

    expect(screen.getByText('system notice')).toBeInTheDocument();
    expect(screen.getByText('Maintenance window in 30 minutes')).toBeInTheDocument();
  });

  it('falls back to alert type when message is missing', () => {
    renderWithAlert({ type: 'ingestion_failed', severity: 'critical' });
    expect(screen.getByText('ingestion failed')).toBeInTheDocument();
  });

  it('dismisses alert when close button is clicked', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    renderWithAlert({
      type: 'system_notice',
      message: 'Dismiss me',
      severity: 'info',
    });

    const banner = screen.getByRole('status');
    expect(banner).toHaveClass('translate-y-0');

    await user.click(screen.getByRole('button', { name: 'Dismiss alert' }));
    expect(banner).toHaveClass('-translate-y-full');
  });

  it('auto-hides after five seconds', () => {
    renderWithAlert({
      type: 'system_notice',
      message: 'Timed alert',
      severity: 'info',
    });

    const banner = screen.getByRole('status');
    expect(banner).toHaveClass('translate-y-0');

    act(() => {
      jest.advanceTimersByTime(5000);
    });

    expect(banner).toHaveClass('-translate-y-full');
  });

  it('applies warning severity styling', () => {
    renderWithAlert({
      type: 'capacity_warning',
      message: 'High load detected',
      severity: 'warning',
    });

    const banner = screen.getByRole('status');
    expect(banner.className).toMatch(/border-b-accent-sunset/);
    expect(banner.className).toMatch(/bg-canvas-card/);
  });

  it('applies critical severity styling', () => {
    renderWithAlert({
      type: 'engine_failure',
      message: 'LLM unreachable',
      severity: 'critical',
    });

    const banner = screen.getByRole('status');
    expect(banner.className).toMatch(/border-b-hostile/);
    expect(banner.className).toMatch(/bg-canvas-card/);
  });

  it('defaults to info styling for unknown severity', () => {
    renderWithAlert({
      type: 'status_update',
      message: 'Sync complete',
    });

    const banner = screen.getByRole('status');
    expect(banner.className).toMatch(/border-b-accent-breeze/);
  });
});