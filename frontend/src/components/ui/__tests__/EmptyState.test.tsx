import { render, screen } from '@/test/test-utils';
import { EmptyState } from '../EmptyState';

jest.mock('next/link', () => {
  return function MockLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  };
});

describe('EmptyState', () => {
  it('renders title and action link', () => {
    render(
      <EmptyState
        title="No wars on record yet"
        description="Start a theater from Play."
        actionLabel="Launch war"
        actionHref="/play"
      />
    );
    expect(screen.getByText('No wars on record yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Launch war' })).toHaveAttribute('href', '/play');
  });
});