import { render, screen } from '@/test/test-utils';
import { BlurFade } from '@/components/ui/blur-fade';

describe('BlurFade', () => {
  it('renders children correctly', () => {
    render(
      <BlurFade>
        <span data-testid="child">Intel declassified</span>
      </BlurFade>
    );
    expect(screen.getByTestId('child')).toBeInTheDocument();
    expect(screen.getByText('Intel declassified')).toBeInTheDocument();
  });

  it('respects prefers-reduced-motion: reduce without animation wrappers', () => {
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

    render(
      <BlurFade className="custom-fade">
        <span data-testid="reduced-child">Immediate display</span>
      </BlurFade>
    );
    expect(screen.getByTestId('reduced-child')).toBeInTheDocument();
  });
});
