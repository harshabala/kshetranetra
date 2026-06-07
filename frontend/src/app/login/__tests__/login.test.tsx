import { render, screen, waitFor } from '@/test/test-utils';
import userEvent from '@testing-library/user-event';
import LoginPage from '../page';

const mockPush = jest.fn();
const mockLogin = jest.fn();
const mockSearchParamsGet = jest.fn();
const authState = {
  login: mockLogin,
  loading: false,
  error: null as string | null,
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
    mockSearchParamsGet.mockReset();
    mockSearchParamsGet.mockReturnValue(null);
    mockLogin.mockResolvedValue(false);
    authState.loading = false;
    authState.error = null;
    authState.login = mockLogin;
  });

  it('renders the KSHETRANETRA branding', () => {
    render(<LoginPage />);
    expect(screen.getByText('KSHETRANETRA')).toBeInTheDocument();
    expect(screen.getByText('SECURE AUTHENTICATION')).toBeInTheDocument();
  });

  it('renders clearance email and security credentials fields', () => {
    render(<LoginPage />);
    expect(screen.getByText('Clearance Email')).toBeInTheDocument();
    expect(screen.getByText('Security Credentials')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('agent@defense.gov')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('••••••••••')).toBeInTheDocument();
  });

  it('renders the authenticate submit button', () => {
    render(<LoginPage />);
    expect(screen.getByRole('button', { name: 'AUTHENTICATE' })).toBeInTheDocument();
  });

  it('renders the create account registration link', () => {
    render(<LoginPage />);
    expect(screen.getByText(/no account yet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create Account' })).toHaveAttribute('href', '/register');
  });

  it('renders secure channel footer messaging', () => {
    render(<LoginPage />);
    expect(screen.getByText('SECURE COMMUNICATION CHANNEL ESTABLISHED')).toBeInTheDocument();
    expect(screen.getByText('ALL TRANSMISSIONS ARE MONITORED AND LOGGED')).toBeInTheDocument();
  });

  it('submits credentials via login on form submit', async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByPlaceholderText('agent@defense.gov'), 'agent@test.mil');
    await user.type(screen.getByPlaceholderText('••••••••••'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'AUTHENTICATE' }));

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
    await user.click(screen.getByRole('button', { name: 'AUTHENTICATE' }));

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
    await user.click(screen.getByRole('button', { name: 'AUTHENTICATE' }));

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
    await user.click(screen.getByRole('button', { name: 'AUTHENTICATE' }));

    await waitFor(() => expect(mockLogin).toHaveBeenCalled());
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('shows error message when auth hook reports failure', () => {
    authState.error = 'Invalid credentials';
    render(<LoginPage />);
    expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
  });

  it('shows authenticating label and disables button while loading', () => {
    authState.loading = true;
    render(<LoginPage />);
    expect(screen.getByRole('button', { name: 'AUTHENTICATING...' })).toBeDisabled();
  });
});