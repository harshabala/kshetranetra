import { render, screen } from '@/test/test-utils';
import Badge from '@/components/Badge';

describe('Badge', () => {
  it('renders label with variant classes', () => {
    const { rerender } = render(<Badge label="HOSTILE" variant="danger" />);
    expect(screen.getByText('HOSTILE')).toBeInTheDocument();

    rerender(<Badge label="FRIENDLY" variant="success" size="md" pulse />);
    const el = screen.getByText('FRIENDLY');
    expect(el.className).toMatch(/animate-pulse/);
    expect(el.className).toMatch(/text-\[10px\]/);
  });
});