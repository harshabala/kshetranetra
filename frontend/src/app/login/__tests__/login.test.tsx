import { render, screen, waitFor } from '@/test/test-utils';
import userEvent from '@testing-library/user-event';
import LoginPage from '../page';

const mockPush = jest.fn();
const mockLogin = jest.fn();
const mockSearchParamsGet = jest.fn();
const mockContinueAsGuest = jest.fn();
const authState = {
  login: mockLogin,
  loading: false,
  error: null as string | null,
  continueAsGuest: mockContinueAsGuest,
  devGuestMode: true,
};

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => ({
    get: (key: string) => mockSearchParamsGet(key),
  }),
}));

jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => authState,
}));

jest.mock('next/link', () => {
  return function MockLink({ href, children }: { href: string; children: React.ReactNode }) {
    return <a href={href}>{children}</a>;
  };
});

describe('Login page', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockLogin.mockReset();
    mockContinueAsGuest.mockReset();
    mockSearchParamsGet.mockReset();
    mockSearchParamsGet.mockReturnValue(null);
    mockLogin.mockResolvedValue(false);
    mockContinueAsGuest.mockReturnValue(true);
    authState.loading = false;
    authState.error = null;
    authState.login = mockLogin;
    authState.continueAsGuest = mockContinueAsGuest;
    authState.devGuestMode = true;
  });

  it('renders the KshetraNetra branding', () => {
    render(<LoginPage />);
    expect(screen.getByText('KshetraNetra')).toBeInTheDocument();
    expect(screen.getByText('Sign in to your account')).toBeInTheDocument();
  });

  it('renders email and password fields', () => {
    render(<LoginPage />);
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('agent@defense.gov')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('••••••••••')).toBeInTheDocument();
  });

  it('renders the sign in submit button', () => {
    render(<LoginPage />);
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('renders the create account registration link', () => {
    render(<LoginPage />);
    expect(screen.getByText(/no account yet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute('href', '/register');
  });

  it('submits credentials via login on form submit', async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByPlaceholderText('agent@defense.gov'), 'agent@test.mil');
    await user.type(screen.getByPlaceholderText('••••••••••'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: 'agent@test.mil',
        password: 'secret123',
      });
    });
  });

  it('redirects to war-room on successful login', async () => {
    mockLogin.mockResolvedValueOnce(true);
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByPlaceholderText('agent@defense.gov'), 'agent@test.mil');
    await user.type(screen.getByPlaceholderText('••••••••••'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/war-room');
    });
  });

  it('redirects to safe next path from query string', async () => {
    mockSearchParamsGet.mockImplementation((key: string) => (key === 'next' ? '/analytics' : null));
    mockLogin.mockResolvedValueOnce(true);
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByPlaceholderText('agent@defense.gov'), 'agent@test.mil');
    await user.type(screen.getByPlaceholderText('••••••••••'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/analytics');
    });
  });

  it('does not redirect when login fails', async () => {
    mockLogin.mockResolvedValueOnce(false);
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByPlaceholderText('agent@defense.gov'), 'bad@test.mil');
    await user.type(screen.getByPlaceholderText('••••••••••'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(mockLogin).toHaveBeenCalled());
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('shows error message when auth hook reports failure', () => {
    authState.error = 'Invalid credentials';
    render(<LoginPage />);
    expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
  });

  it('shows signing in label and disables button while loading', () => {
    authState.loading = true;
    render(<LoginPage />);
    expect(screen.getByRole('button', { name: 'Signing in…' })).toBeDisabled();
  });

  it('renders continue as guest when dev guest mode is enabled', () => {
    render(<LoginPage />);
    expect(screen.getByRole('button', { name: 'Continue as guest' })).toBeInTheDocument();
  });

  it('redirects after continue as guest', async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.click(screen.getByRole('button', { name: 'Continue as guest' }));

    await waitFor(() => {
      expect(mockContinueAsGuest).toHaveBeenCalled();
      expect(mockPush).toHaveBeenCalledWith('/war-room');
    });
  });

  it('hides guest bypass when dev guest mode is disabled', () => {
    authState.devGuestMode = false;
    render(<LoginPage />);
    expect(screen.queryByRole('button', { name: 'Continue as guest' })).not.toBeInTheDocument();
  });
});