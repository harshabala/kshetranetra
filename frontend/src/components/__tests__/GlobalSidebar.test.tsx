import { render, screen } from '@/test/test-utils';
import GlobalSidebar from '@/components/GlobalSidebar';

jest.mock('next/link', () => {
  return function MockLink({ href, children }: { href: string; children: React.ReactNode }) {
    return <a href={href}>{children}</a>;
  };
});

jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    isGuest: false,
    devGuestMode: true,
    isAuthenticated: false,
    loading: false,
    error: null,
    user: null,
  }),
}));

describe('GlobalSidebar', () => {
  it('renders game-first command nav', () => {
    render(<GlobalSidebar currentPath="/play" />);
    expect(screen.getByText('COMMAND')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'PLAY' })).toHaveAttribute('href', '/play');
    expect(screen.getByRole('link', { name: 'CODEX' })).toHaveAttribute('href', '/codex?from=play');
    expect(screen.getByRole('link', { name: 'MY WARS' })).toHaveAttribute('href', '/my-wars');
    expect(screen.getByRole('link', { name: 'SETTINGS' })).toHaveAttribute('href', '/settings');
    expect(screen.getByText('LEGACY')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'WAR ROOM' })).toHaveAttribute('href', '/war-room');
    expect(screen.getByText('Turn-based wargame')).toBeInTheDocument();
  });
});