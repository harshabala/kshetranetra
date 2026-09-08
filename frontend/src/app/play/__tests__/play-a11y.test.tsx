import { render } from '@/test/test-utils';
import { axe, toHaveNoViolations } from 'jest-axe';
import WargameHub from '@/components/wargame/WargameHub';
import { SCENARIO_PRESETS } from '@/lib/scenarioPresets';

expect.extend(toHaveNoViolations);

jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock('@/lib/api', () => ({
  getLLMSettings: jest.fn().mockResolvedValue({
    provider: 'composer',
    engine_ready: true,
    reachable: true,
  }),
  listWargamePresets: jest.fn().mockResolvedValue({ presets: [] }),
  getWargameTelemetrySummary: jest.fn().mockResolvedValue({ sessions_with_turns: 0 }),
}));

describe('/play hub accessibility', () => {
  it('has no axe violations on the wargame hub shell', async () => {
    const { container } = render(
      <WargameHub
        onStart={jest.fn()}
        onRetryError={jest.fn()}
        starting={false}
        error={null}
      />
    );

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('renders scenario presets for keyboard navigation', () => {
    const { getByRole } = render(
      <WargameHub
        onStart={jest.fn()}
        onRetryError={jest.fn()}
        starting={false}
        error={null}
      />
    );

    expect(getByRole('link', { name: /skip to start controls/i })).toBeInTheDocument();
    expect(SCENARIO_PRESETS.length).toBeGreaterThan(0);
  });

  it('renders updated tutorial hub copy', () => {
    const { getByText } = render(
      <WargameHub
        onStart={jest.fn()}
        onRetryError={jest.fn()}
        starting={false}
        error={null}
      />
    );

    expect(
      getByText('Learn how miscalculation, signaling, and restraint shape escalation in three decisions.')
    ).toBeInTheDocument();
  });
});