import { render, screen } from '@/test/test-utils';
import DemoDataBadge from '@/components/DemoDataBadge';

describe('DemoDataBadge', () => {
  it('renders accessible demo status', () => {
    render(<DemoDataBadge />);
    const badge = screen.getByRole('status');
    expect(badge).toHaveTextContent('DEMO DATA');
    expect(badge).toHaveTextContent('LIVE API UNAVAILABLE');
  });
});