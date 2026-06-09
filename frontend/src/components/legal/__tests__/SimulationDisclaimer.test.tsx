import { render, screen } from '@/test/test-utils';
import SimulationDisclaimer, {
  SIMULATION_DISCLAIMER_TEXT,
} from '@/components/legal/SimulationDisclaimer';

describe('SimulationDisclaimer', () => {
  it('renders the simulation disclaimer text', () => {
    render(<SimulationDisclaimer />);
    expect(screen.getByRole('note', { name: 'Simulation content disclaimer' })).toHaveTextContent(
      SIMULATION_DISCLAIMER_TEXT
    );
  });

  it('applies subtle banner styling', () => {
    render(<SimulationDisclaimer />);
    const banner = screen.getByRole('note', { name: 'Simulation content disclaimer' });
    expect(banner).toHaveClass('border-hairline');
    expect(banner.querySelector('p')).toHaveClass('font-mono');
  });

  it('accepts additional class names', () => {
    render(<SimulationDisclaimer className="mt-4" />);
    expect(screen.getByRole('note', { name: 'Simulation content disclaimer' })).toHaveClass('mt-4');
  });
});