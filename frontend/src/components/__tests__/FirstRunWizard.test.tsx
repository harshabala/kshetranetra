import { act, render, screen, waitFor } from '@testing-library/react';
import FirstRunWizard from '@/components/FirstRunWizard';
import { getLLMSettings } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';

const mockPathname = jest.fn(() => '/play');
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => mockPathname(),
}));
jest.mock('@/lib/api', () => ({ getLLMSettings: jest.fn() }));
jest.mock('@/hooks/useAuth', () => ({ useAuth: jest.fn() }));

const mockSettings = getLLMSettings as jest.MockedFunction<typeof getLLMSettings>;
const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

function signedInAs(role: string) {
  mockUseAuth.mockReturnValue({
    devGuestMode: false,
    isAuthenticated: true,
    user: { id: 'u1', email: 'a@b.c', role },
  } as unknown as ReturnType<typeof useAuth>);
}

const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });

const notReady = { provider: 'anthropic', model: 'm', api_key_set: false, engine_ready: false };

describe('FirstRunWizard', () => {
  beforeEach(() => {
    localStorage.clear();
    mockPathname.mockReturnValue('/play');
    mockSettings.mockReset();
  });

  it('prompts an admin whose engine is not configured', async () => {
    signedInAs('admin');
    mockSettings.mockResolvedValue(notReady);
    render(<FirstRunWizard />);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('never prompts non-admins, who cannot change provider settings', async () => {
    signedInAs('user');
    mockSettings.mockResolvedValue(notReady);
    render(<FirstRunWizard />);
    await flush();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockSettings).not.toHaveBeenCalled();
  });

  it('stays out of the way on the settings page it points to', async () => {
    signedInAs('admin');
    mockPathname.mockReturnValue('/settings/simulation');
    mockSettings.mockResolvedValue(notReady);
    render(<FirstRunWizard />);
    await flush();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('treats a keyless provider that is ready as configured', async () => {
    signedInAs('admin');
    mockSettings.mockResolvedValue({ provider: 'composer', model: 'composer', api_key_set: false, engine_ready: true });
    render(<FirstRunWizard />);
    await waitFor(() => expect(mockSettings).toHaveBeenCalled());
    await flush();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
