import { render, screen } from '@/test/test-utils';
import SimulationSettingsPage from '@/app/settings/simulation/page';

jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('tab=simulation'),
  useRouter: () => ({ replace: jest.fn() }),
}));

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

jest.mock('@/components/settings/LLMSettingsPanel', () => ({
  __esModule: true,
  default: () => <div>LLM settings panel</div>,
}));

jest.mock('@/components/settings/ImageSettingsPanel', () => ({
  __esModule: true,
  default: () => <div>Image settings panel</div>,
}));

jest.mock('@/components/settings/VideoSettingsPanel', () => ({
  __esModule: true,
  default: () => <div>Video settings panel</div>,
}));

describe('SimulationSettingsPage', () => {
  it('renders tabbed simulation engine controls', () => {
    render(<SimulationSettingsPage />);
    expect(screen.getByRole('heading', { name: 'Simulation Engine' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Simulation' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Image generation' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Video generation' })).toBeInTheDocument();
    expect(screen.getByText('LLM game master for live runs')).toBeInTheDocument();
    expect(screen.getByText('LLM settings panel')).toBeInTheDocument();
  });
});