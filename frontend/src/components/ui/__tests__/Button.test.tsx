import { render, screen } from '@/test/test-utils';
import { Button } from '@/components/ui/Button';

jest.mock('next/link', () => {
  return function MockLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  };
});

describe('Button', () => {
  it('renders outline button by default with focus ring classes', () => {
    render(<Button>Sign in</Button>);
    const button = screen.getByRole('button', { name: 'Sign in' });
    expect(button.className).toMatch(/border-white\/25/);
    expect(button.className).toMatch(/focus-visible:ring/);
    expect(button.className).toMatch(/font-normal/);
  });

  it('renders primary variant when specified', () => {
    render(<Button variant="primary">Submit</Button>);
    const button = screen.getByRole('button', { name: 'Submit' });
    expect(button.className).toMatch(/bg-primary/);
  });

  it('renders outline-sm variant', () => {
    render(
      <Button variant="outline-sm" type="button">
        HELP
      </Button>
    );
    const button = screen.getByRole('button', { name: 'HELP' });
    expect(button.className).toMatch(/px-3/);
    expect(button.className).toMatch(/border-white\/25/);
  });

  it('renders as link when href is provided', () => {
    render(
      <Button variant="outline" href="/register">
        Create account
      </Button>
    );
    const link = screen.getByRole('link', { name: 'Create account' });
    expect(link).toHaveAttribute('href', '/register');
    expect(link.className).toMatch(/rounded-pill/);
  });

  it('renders disabled link as non-navigable span', () => {
    render(
      <Button href="/register" disabled>
        Create account
      </Button>
    );
    expect(screen.queryByRole('link', { name: 'Create account' })).not.toBeInTheDocument();
    const span = screen.getByText('Create account');
    expect(span.tagName).toBe('SPAN');
    expect(span).toHaveAttribute('aria-disabled', 'true');
    expect(span.className).toMatch(/pointer-events-none/);
  });

  it('disables button and applies disabled styles', () => {
    render(
      <Button disabled>
        Signing in…
      </Button>
    );
    const button = screen.getByRole('button', { name: 'Signing in…' });
    expect(button).toBeDisabled();
    expect(button.className).toMatch(/opacity-50/);
  });
});