import { render, screen } from '@testing-library/react';
import CausalChain from '@/components/wargame/CausalChain';
import type { CausalEntry } from '@/lib/wargame';

const entry = (turn: number, text: string, effects: string[]): CausalEntry => ({
  turn,
  decision: { kind: 'choice', text },
  effects: effects.map((t) => ({ kind: 'escalation', text: t })),
  stated_reasons: [],
  weight: 1,
});

describe('CausalChain', () => {
  it('renders each decision with its recorded effects', () => {
    render(
      <CausalChain
        record={[entry(2, 'Pre-position strike corps', ['Escalation rose from 4 to 5.']), entry(3, 'Activate the hotline', [])]}
      />
    );
    expect(screen.getByText('Turn 2: Pre-position strike corps')).toBeInTheDocument();
    expect(screen.getByText('Escalation rose from 4 to 5.')).toBeInTheDocument();
    expect(screen.getByText('No recorded change in state.')).toBeInTheDocument();
  });

  it('renders nothing for an empty record', () => {
    const { container } = render(<CausalChain record={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
