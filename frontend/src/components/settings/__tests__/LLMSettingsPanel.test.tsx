import { render, screen } from '@/test/test-utils';
import userEvent from '@testing-library/user-event';
import LLMSettingsPanel from '@/components/settings/LLMSettingsPanel';
import { useApiData } from '@/hooks/useApiData';
import { updateLLMSettings } from '@/lib/api';
import type { LLMSettingsResponse } from '@/lib/api';

jest.mock('@/hooks/useApiData');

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

jest.mock('@/lib/api', () => ({
  applyRecommendedLLMModel: jest.fn(),
  scanLLMModels: jest.fn(),
  testLLMSettings: jest.fn(),
  updateLLMSettings: jest.fn(),
}));

const mockUseApiData = useApiData as jest.MockedFunction<typeof useApiData>;
const mockUpdateLLMSettings = updateLLMSettings as jest.MockedFunction<typeof updateLLMSettings>;

const BASE_DATA: LLMSettingsResponse = {
  provider: 'gemini',
  model: 'gemini-2.5-flash',
  api_key_set: true,
  api_key_primary_set: true,
  engine_ready: true,
  reachable: true,
  generation_ok: true,
};

describe('LLMSettingsPanel degradation and failover', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseApiData.mockReturnValue({
      data: BASE_DATA,
      loading: false,
      error: null,
      apiError: null,
      isDemoData: false,
      refetch: jest.fn(),
    } as ReturnType<typeof useApiData<LLMSettingsResponse>>);
  });

  it('shows degradation banner with active and configured providers', () => {
    mockUseApiData.mockReturnValue({
      data: {
        ...BASE_DATA,
        degraded: true,
        active_provider: 'groq',
        message:
          'Primary provider (gemini) is unavailable. Responses are using fallback provider (groq).',
      },
      loading: false,
      error: null,
      apiError: null,
      isDemoData: false,
      refetch: jest.fn(),
    } as ReturnType<typeof useApiData<LLMSettingsResponse>>);

    render(<LLMSettingsPanel />);

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText(/fallback provider \(groq\)/i)).toBeInTheDocument();
    expect(screen.getByText('groq')).toBeInTheDocument();
    expect(screen.getByText('gemini')).toBeInTheDocument();
  });

  it('renders fallback provider fields and saves via PUT /api/settings/llm', async () => {
    const user = userEvent.setup();
    mockUpdateLLMSettings.mockResolvedValue({
      ...BASE_DATA,
      fallback_provider: 'groq',
      fallback_model: 'llama-3.3-70b-versatile',
    });

    render(<LLMSettingsPanel />);

    const fallbackSelects = screen.getAllByRole('combobox');
    const fallbackProviderSelect = fallbackSelects.find(
      (select) => select.closest('label')?.textContent?.includes('Fallback provider')
    );
    expect(fallbackProviderSelect).toBeDefined();

    await user.selectOptions(fallbackProviderSelect!, 'groq');
    await user.click(screen.getByRole('button', { name: 'Save settings' }));

    expect(mockUpdateLLMSettings).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'gemini',
        model: 'gemini-2.5-flash',
        fallback_provider: 'groq',
      })
    );
  });
});