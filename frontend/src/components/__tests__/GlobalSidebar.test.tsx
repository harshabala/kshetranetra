import { render, screen } from '@/test/test-utils';
import GlobalSidebar from '@/components/GlobalSidebar';

jest.mock('next/link', () => {
  return function MockLink({ href, children }: { href: string; children: React.ReactNode }) {
    return <a href={href}>{children}</a>;
  };
});

describe('GlobalSidebar', () => {
  it('renders simulate and research nav groups', () => {
    render(<GlobalSidebar currentPath="/war-room" />);
    expect(screen.getByText('SIMULATE')).toBeInTheDocument();
    expect(screen.getByText('RESEARCH')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'WAR ROOM' })).toHaveAttribute('href', '/war-room');
    expect(screen.getByRole('link', { name: 'NUCLEAR' })).toHaveAttribute('href', '/nuclear');
  });
});