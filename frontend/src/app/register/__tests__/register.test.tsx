import { render, screen, waitFor } from '@/test/test-utils';
import userEvent from '@testing-library/user-event';
import RegisterPage from '../page';

const mockPush = jest.fn();
const mockRegister = jest.fn();
const mockSearchParamsGet = jest.fn();
const mockContinueAsGuest = jest.fn();
const authState = {
  register: mockRegister,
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

describe('Register page', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockRegister.mockReset();
    mockContinueAsGuest.mockReset();
    mockSearchParamsGet.mockReset();
    mockSearchParamsGet.mockReturnValue(null);
    mockRegister.mockResolvedValue(false);
    mockContinueAsGuest.mockReturnValue(true);
    authState.loading = false;
    authState.error = null;
    authState.register = mockRegister;
    authState.continueAsGuest = mockContinueAsGuest;
    authState.devGuestMode = true;
  });

  it('renders the registration form', () => {
    render(<RegisterPage />);
    expect(screen.getByText('Create your account')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create account' })).toBeInTheDocument();
  });

  it('renders required Terms of Service acceptance checkbox', () => {
    render(<RegisterPage />);
    expect(screen.getByRole('checkbox', { name: /terms of service/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Terms of Service' })).toHaveAttribute('href', '/legal/terms');
  });

  it('blocks submit when terms are not accepted', async () => {
    const user = userEvent.setup();
    render(<RegisterPage />);

    await user.type(screen.getByLabelText('Email'), 'agent@test.mil');
    await user.type(screen.getByLabelText('Password (min 8 characters)'), 'secret1234');
    await user.type(screen.getByLabelText('Confirm password'), 'secret1234');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => {
      expect(screen.getByText('You must accept the Terms of Service')).toBeInTheDocument();
    });
    expect(mockRegister).not.toHaveBeenCalled();
  });

  it('submits registration with terms acceptance', async () => {
    mockRegister.mockResolvedValueOnce(true);
    const user = userEvent.setup();
    render(<RegisterPage />);

    await user.type(screen.getByLabelText('Email'), 'agent@test.mil');
    await user.type(screen.getByLabelText('Password (min 8 characters)'), 'secret1234');
    await user.type(screen.getByLabelText('Confirm password'), 'secret1234');
    await user.click(screen.getByRole('checkbox', { name: /terms of service/i }));
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        email: 'agent@test.mil',
        password: 'secret1234',
        display_name: undefined,
        password_confirm: 'secret1234',
        accept_terms: true,
      });
    });
  });
});