import { render, screen, waitFor } from '@/test/test-utils';
import userEvent from '@testing-library/user-event';
import FirstRunWizard from '@/components/FirstRunWizard';

const mockPush = jest.fn();
let mockPathname = '/codex';
const mockGetLLMSettings = jest.fn();
const mockUpdateLLMSettings = jest.fn();
const authState = {
  devGuestMode: false,
  isAuthenticated: true,
  user: { id: 'u1', email: 'admin@example.test', role: 'admin' } as { id: string; email: string; role?: string } | null,
};

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => mockPathname,
}));

jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => authState,
}));

jest.mock('@/lib/api', () => ({
  getLLMSettings: (...args: unknown[]) => mockGetLLMSettings(...args),
  updateLLMSettings: (...args: unknown[]) => mockUpdateLLMSettings(...args),
}));

describe('FirstRunWizard', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockPush.mockReset();
    mockGetLLMSettings.mockReset().mockResolvedValue({ api_key_set: false });
    mockUpdateLLMSettings.mockReset();
    mockPathname = '/codex';
    authState.devGuestMode = false;
    authState.isAuthenticated = true;
    authState.user = { id: 'u1', email: 'admin@example.test', role: 'admin' };
  });

  it('opens a labelled dialog for an admin with no engine key', async () => {
    render(<FirstRunWizard />);
    const dialog = await screen.findByRole('dialog', { name: /let's get started/i });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('button', { name: /configure engine/i })).toHaveFocus();
  });

  it.each(['/settings/simulation', '/settings', '/login', '/register', '/play'])(
    'never covers %s',
    async (path) => {
      mockPathname = path;
      render(<FirstRunWizard />);
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(mockGetLLMSettings).not.toHaveBeenCalled();
    },
  );

  it('stays closed for non-admins, who cannot change provider settings', async () => {
    authState.user = { id: 'u2', email: 'player@example.test', role: 'user' };
    render(<FirstRunWizard />);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(mockGetLLMSettings).not.toHaveBeenCalled();
  });

  it('dismisses without navigating away and remembers the choice', async () => {
    const user = userEvent.setup();
    render(<FirstRunWizard />);
    await user.click(await screen.findByRole('button', { name: /skip for now/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
    expect(window.localStorage.getItem('kn-first-run-wizard-dismissed')).toBe('1');
  });

  it('closes on Escape', async () => {
    const user = userEvent.setup();
    render(<FirstRunWizard />);
    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('sends the admin to the engine settings instead of saving a hardcoded model', async () => {
    const user = userEvent.setup();
    render(<FirstRunWizard />);
    await user.click(await screen.findByRole('button', { name: /configure engine/i }));
    expect(mockPush).toHaveBeenCalledWith('/settings/simulation');
    expect(mockUpdateLLMSettings).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
