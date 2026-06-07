import { render, screen } from '@/test/test-utils';
import ApiErrorBanner from '@/components/ApiErrorBanner';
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

describe('ApiErrorBanner', () => {
  it('returns null when no error', () => {
    const { container } = render(<ApiErrorBanner error={null} />);
    expect(container.firstChild).toBeNull();
  });

  it('shows engine configure link for LLM errors', () => {
    render(
      <ApiErrorBanner error={new ApiError('Engine missing', 'ENGINE_NOT_CONFIGURED', 503)} />
    );
    expect(screen.getByText(/ENGINE NOT CONFIGURED/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'CONFIGURE ENGINE' })).toHaveAttribute('href', '/settings/llm');
  });

  it('parses string errors mentioning llm', () => {
    render(<ApiErrorBanner error="LLM key not configured" />);
    expect(screen.getByRole('link', { name: 'CONFIGURE ENGINE' })).toBeInTheDocument();
  });
});