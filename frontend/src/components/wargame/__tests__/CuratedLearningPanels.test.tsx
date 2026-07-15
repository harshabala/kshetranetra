import { render, screen } from '@/test/test-utils';
import { axe, toHaveNoViolations } from 'jest-axe';
import EnemyCommanderPanel from '@/components/wargame/EnemyCommanderPanel';
import AdvisorNotes from '@/components/wargame/AdvisorNotes';
import AdjudicationReveal from '@/components/wargame/AdjudicationReveal';
import EscalationMeter from '@/components/wargame/EscalationMeter';
import type { AdjudicationExplanation, AdvisorNote, EnemyCommanderAssessment } from '@/lib/wargame';

expect.extend(toHaveNoViolations);

const citation = {
  key: 'lac-agreement',
  title: 'India–China LAC agreement',
  url: 'https://example.test/lac-agreement',
  confidence: 'high' as const,
};

const commander: EnemyCommanderAssessment = {
  actor: 'PLA Western Theater Command',
  mlcoa: { summary: 'Reinforce the patrol and pursue a local commander meeting.', domain: 'land', risk: 'medium' },
  mdcoa: { summary: 'Use coercive fire demonstrations to compel withdrawal.', domain: 'land', risk: 'high' },
  rationale: 'Restore local patrol access without expanding the crisis.',
};

const notes: AdvisorNote = { summary: 'A local disengagement channel remains available.', citations: [citation] };

const adjudication: AdjudicationExplanation = {
  force_modifier: 0, terrain_modifier: -1, logistics_modifier: -1, doctrine_modifier: 0, roll: 1, success_probability: 0.55,
  rationale: ['Terrain and logistics constrained both sides; the bounded roll favoured de-escalation.'],
};

describe('curated learning panels', () => {
  it('renders cited commander, adviser, and adjudication information', () => {
    render(
      <>
        <EnemyCommanderPanel assessment={commander} />
        <AdvisorNotes note={notes} />
        <AdjudicationReveal adjudication={adjudication} />
      </>
    );

    expect(screen.getByRole('region', { name: 'Enemy commander assessment' })).toBeInTheDocument();
    expect(screen.getByText(/Most likely course of action/i)).toBeInTheDocument();
    expect(screen.getByText(commander.mlcoa.summary)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Advisor notes' })).toBeInTheDocument();
    expect(screen.getByText(notes.summary)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Adjudication explanation' })).toBeInTheDocument();
    expect(screen.getByText(/Terrain and logistics/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /LAC agreement/i })).toBeInTheDocument();
  });

  it('is accessible and remains absent without Scene v2 values', async () => {
    const { container, rerender } = render(
      <>
        <EnemyCommanderPanel assessment={commander} />
        <AdvisorNotes note={notes} />
        <AdjudicationReveal adjudication={adjudication} />
      </>
    );

    expect(await axe(container)).toHaveNoViolations();

    rerender(
      <>
        <EnemyCommanderPanel assessment={null} />
        <AdvisorNotes note={null} />
        <AdjudicationReveal adjudication={null} />
      </>
    );
    expect(screen.queryByRole('region', { name: 'Enemy commander assessment' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Advisor notes' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Adjudication explanation' })).not.toBeInTheDocument();
  });

  it('uses the authored sixteen-rung scale when supplied', () => {
    render(<EscalationMeter level={12} maxLevel={16} />);
    expect(screen.getByRole('meter', { name: 'Escalation level 12 of 16' })).toHaveAttribute('aria-valuenow', '12');
  });
});
