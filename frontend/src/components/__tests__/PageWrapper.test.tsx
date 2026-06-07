import { render, screen } from '@/test/test-utils';
import PageWrapper from '@/components/PageWrapper';
import { ApiError } from '@/lib/api-errors';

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

describe('PageWrapper', () => {
  it('renders title and subtitle', () => {
    render(
      <PageWrapper title="TEST THEATER" subtitle="OPS // LIVE">
        <p>content</p>
      </PageWrapper>
    );
    expect(screen.getByRole('heading', { name: 'TEST THEATER' })).toBeInTheDocument();
    expect(screen.getByText('OPS // LIVE')).toBeInTheDocument();
    expect(screen.getByText('content')).toBeInTheDocument();
  });

  it('shows loading state and hides children', () => {
    render(
      <PageWrapper title="LOAD" loading>
        <p>hidden</p>
      </PageWrapper>
    );
    expect(screen.getByText(/Retrieving data/i)).toBeInTheDocument();
    expect(screen.queryByText('hidden')).not.toBeInTheDocument();
  });

  it('shows demo badge and error banner', () => {
    render(
      <PageWrapper title="INTEL" isDemoData error={new ApiError('Sign in required.', 'AUTH_REQUIRED', 401)}>
        <p>body</p>
      </PageWrapper>
    );
    expect(screen.getByRole('status')).toHaveTextContent(/DEMO DATA/);
    expect(screen.getByText(/AUTH REQUIRED/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'SIGN IN' })).toHaveAttribute('href', '/login?next=/war-room');
  });

  it('renders stats bar', () => {
    render(
      <PageWrapper title="STATS" stats={[{ label: 'EVENTS', value: 42 }]}>
        <span />
      </PageWrapper>
    );
    expect(screen.getByText('EVENTS')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
  });
});