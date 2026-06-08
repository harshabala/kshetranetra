import { render, screen } from '@testing-library/react';
import HiddenObjectiveTracker from '@/components/wargame/HiddenObjectiveTracker';
import RandomEventBanner from '@/components/wargame/RandomEventBanner';

describe('RandomEventBanner', () => {
  it('renders random event headline and detail', () => {
    render(
      <RandomEventBanner event="Cyber probe detected: SIGINT reports coordinated intrusion attempts." />
    );
    expect(screen.getByText(/Cyber probe detected/i)).toBeInTheDocument();
    expect(screen.getByText(/SIGINT reports/i)).toBeInTheDocument();
  });
});

describe('HiddenObjectiveTracker', () => {
  const objective = {
    id: 'de-escalate-no-nuclear',
    label: 'De-escalate below level 5 without nuclear release',
    reveal_at_turn: 3,
  };

  it('shows classified placeholder before reveal turn', () => {
    render(
      <HiddenObjectiveTracker objective={objective} currentTurn={2} met={null} />
    );
    expect(screen.getByText('?')).toBeInTheDocument();
    expect(screen.getByText(/Reveals turn 3/i)).toBeInTheDocument();
  });

  it('shows objective label and status after reveal', () => {
    render(
      <HiddenObjectiveTracker objective={objective} currentTurn={4} met={true} />
    );
    expect(screen.getByText(objective.label)).toBeInTheDocument();
    expect(screen.getByText(/Status: Achieved/i)).toBeInTheDocument();
  });
});