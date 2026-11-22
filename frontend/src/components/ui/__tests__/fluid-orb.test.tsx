import { render } from '@/test/test-utils';
import { FluidOrb } from '@/components/ui/fluid-orb';

describe('FluidOrb', () => {
  it('renders canvas element with proper dimensions', () => {
    const { container } = render(<FluidOrb size={64} color="#FF0000" data-testid="fluid-orb" />);
    const orb = container.querySelector('[data-slot="fluid-orb"]');
    expect(orb).toBeInTheDocument();
    expect(orb).toHaveStyle({ width: '64px', height: '64px' });
    expect(orb?.querySelector('canvas')).toBeInTheDocument();
  });

  it('renders with default props and handles missing webgl gracefully', () => {
    const { container } = render(<FluidOrb />);
    const orb = container.querySelector('[data-slot="fluid-orb"]');
    expect(orb).toBeInTheDocument();
  });

  it('respects prefers-reduced-motion media query without crashing', () => {
    window.matchMedia = jest.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion: reduce'),
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    }));

    const { container } = render(<FluidOrb size={48} />);
    const orb = container.querySelector('[data-slot="fluid-orb"]');
    expect(orb).toBeInTheDocument();
  });
});
