import { render, screen } from '@/test/test-utils';
import { axe, toHaveNoViolations } from 'jest-axe';
import ScenarioProvenance from '@/components/wargame/ScenarioProvenance';
import type { LadderState, TriggerCard } from '@/lib/wargame';

jest.mock('@/lib/api', () => ({
  getIntelFreshness: jest.fn().mockResolvedValue({ label: 'FRESH', staleness_days: 2, collected_on: '2026-07-16' }),
}));

expect.extend(toHaveNoViolations);

const citation = {
  key: 'mea-lac-2020',
  title: 'India--China Agreement on Disengagement and De-escalation',
  url: 'https://www.mea.gov.in/press-releases.htm',
  confidence: 'high' as const,
};

const trigger: TriggerCard = {
  id: 'tawang-patrol-contact',
  title: 'Patrol contact near Tawang',
  summary: 'A disputed patrol route produces injuries.',
  citations: [citation],
};

const ladderState: LadderState = {
  rung: 4,
  label: 'Patrol crisis',
  description: 'Reinforced patrols',
  off_ramps: ['Local disengagement'],
  citations: [citation],
};

describe('ScenarioProvenance', () => {
  it('renders the selected cited trigger and authored escalation off-ramp', async () => {
    render(<ScenarioProvenance trigger={trigger} ladderState={ladderState} dyad="IND-CHN" />);

    expect(screen.getByRole('region', { name: 'Curated scenario context' })).toBeInTheDocument();
    expect(screen.getByText('Patrol contact near Tawang')).toBeInTheDocument();
    expect(screen.getByText('Rung 4 · Patrol crisis')).toBeInTheDocument();
    expect(screen.getByText('Local disengagement')).toBeInTheDocument();
    expect(screen.getAllByText(/High confidence/)).toHaveLength(2);
    expect(screen.getAllByRole('link', { name: /India--China Agreement/i })).toHaveLength(2);
    expect(await screen.findByText('Intel FRESH · 2d old')).toBeInTheDocument();
  });

  it('is accessible and stays absent for legacy scenes', async () => {
    const { container, rerender } = render(
      <ScenarioProvenance trigger={trigger} ladderState={ladderState} />
    );

    expect(await axe(container)).toHaveNoViolations();

    rerender(<ScenarioProvenance trigger={null} ladderState={null} />);
    expect(screen.queryByRole('region', { name: 'Curated scenario context' })).not.toBeInTheDocument();
  });
});
