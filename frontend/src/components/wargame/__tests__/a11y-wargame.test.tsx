import { render, screen } from '@/test/test-utils';
import userEvent from '@testing-library/user-event';
import { axe, toHaveNoViolations } from 'jest-axe';
import DecisionDeck from '@/components/wargame/DecisionDeck';

expect.extend(toHaveNoViolations);
import EscalationMeter from '@/components/wargame/EscalationMeter';
import SituationPanel from '@/components/wargame/SituationPanel';
import type { Choice } from '@/lib/wargame';

const mockChoices: Choice[] = [
  {
    id: 'hold-fire',
    label: 'Hold fire',
    domain: 'diplomatic',
    risk: 'low',
    description: 'Maintain current posture and avoid escalation.',
  },
  {
    id: 'limited-strike',
    label: 'Limited counterforce strike',
    domain: 'kinetic',
    risk: 'high',
    description: 'Authorize a constrained strike on military targets.',
  },
];

describe('wargame accessibility', () => {
  describe('DecisionDeck', () => {
    const onSelectChoice = jest.fn();
    const onSubmitFreetext = jest.fn().mockResolvedValue(undefined);

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('exposes a labelled choice group with aria-pressed buttons', () => {
      render(
        <DecisionDeck
          choices={mockChoices}
          allowFreetext={false}
          disabled={false}
          resolving={false}
          onSelectChoice={onSelectChoice}
          onSubmitFreetext={onSubmitFreetext}
        />
      );

      const group = screen.getByRole('group', { name: 'Course of action choices' });
      expect(group).toBeInTheDocument();

      const buttons = screen.getAllByRole('button');
      expect(buttons).toHaveLength(2);
      expect(buttons[0]).toHaveAttribute('aria-pressed', 'false');
      expect(buttons[0]).toHaveAttribute(
        'aria-label',
        'Hold fire, low risk, diplomatic'
      );
      expect(buttons[1]).toHaveAttribute(
        'aria-label',
        'Limited counterforce strike, high risk, kinetic'
      );
    });

    it('selects a choice with Enter and Space keyboard input', async () => {
      const user = userEvent.setup();

      render(
        <DecisionDeck
          choices={mockChoices}
          allowFreetext={false}
          disabled={false}
          resolving={false}
          onSelectChoice={onSelectChoice}
          onSubmitFreetext={onSubmitFreetext}
        />
      );

      const firstChoice = screen.getByRole('button', {
        name: 'Hold fire, low risk, diplomatic',
      });

      firstChoice.focus();
      expect(firstChoice).toHaveFocus();

      await user.keyboard('{Enter}');
      expect(onSelectChoice).toHaveBeenCalledWith('hold-fire');
      expect(firstChoice).toHaveAttribute('aria-pressed', 'true');

      const secondChoice = screen.getByRole('button', {
        name: 'Limited counterforce strike, high risk, kinetic',
      });
      secondChoice.focus();
      await user.keyboard(' ');
      expect(onSelectChoice).toHaveBeenCalledWith('limited-strike');
      expect(secondChoice).toHaveAttribute('aria-pressed', 'true');
    });

    it('passes axe on the decision deck', async () => {
      const { container } = render(
        <DecisionDeck
          choices={mockChoices}
          allowFreetext
          disabled={false}
          resolving={false}
          onSelectChoice={onSelectChoice}
          onSubmitFreetext={onSubmitFreetext}
        />
      );

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('marks the deck busy while resolving', () => {
      render(
        <DecisionDeck
          choices={mockChoices}
          allowFreetext={false}
          disabled={false}
          resolving
          onSelectChoice={onSelectChoice}
          onSubmitFreetext={onSubmitFreetext}
        />
      );

      expect(screen.getByRole('region', { name: /your orders/i })).toHaveAttribute(
        'aria-busy',
        'true'
      );
      expect(screen.queryByRole('status', { name: 'Executing orders' })).not.toBeInTheDocument();
    });
  });

  describe('SituationPanel', () => {
    it('announces turn updates via aria-live regions', () => {
      const { rerender } = render(
        <SituationPanel
          situation="Enemy forces massing near the border."
          simTime="Day 1, 06:00 Z"
          turn={1}
        />
      );

      expect(screen.getByText('Turn 1').parentElement).toHaveAttribute('aria-live', 'polite');
      expect(screen.getByText(/Enemy forces massing/)).toHaveAttribute('aria-live', 'polite');

      rerender(
        <SituationPanel
          situation="Artillery exchanges reported overnight."
          simTime="Day 2, 06:00 Z"
          turn={2}
        />
      );

      expect(screen.getByText('Turn 2')).toBeInTheDocument();
      expect(screen.getByText(/Artillery exchanges/)).toBeInTheDocument();
    });
  });

  describe('EscalationMeter', () => {
    it('exposes meter semantics with aria-valuenow', () => {
      render(<EscalationMeter level={7} compact />);

      const meter = screen.getByRole('meter', { name: 'Escalation level 7 of 10' });
      expect(meter).toHaveAttribute('aria-valuenow', '7');
      expect(meter).toHaveAttribute('aria-valuemin', '1');
      expect(meter).toHaveAttribute('aria-valuemax', '10');
    });
  });
});