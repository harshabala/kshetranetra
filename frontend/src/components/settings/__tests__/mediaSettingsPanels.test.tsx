import { render, screen } from '@/test/test-utils';
import userEvent from '@testing-library/user-event';
import ImageSettingsPanel from '@/components/settings/ImageSettingsPanel';
import VideoSettingsPanel from '@/components/settings/VideoSettingsPanel';
import { useApiData } from '@/hooks/useApiData';
import type { ImageSettingsResponse, VideoSettingsResponse } from '@/lib/api';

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
  updateImageSettings: jest.fn(),
  updateVideoSettings: jest.fn(),
}));

const mockUseApiData = useApiData as jest.MockedFunction<typeof useApiData>;

const STUB_WARNING =
  'This provider is not wired yet — generation will fail. Use mock for local/CI.';

const IMAGE_DATA: ImageSettingsResponse = {
  provider: 'mock',
  api_key_set: false,
  max_per_session: 3,
  status: 'ready',
  media_ready: true,
};

const VIDEO_DATA: VideoSettingsResponse = {
  provider: 'mock',
  api_key_set: false,
  max_clips: 8,
  max_per_user_per_day: 3,
  status: 'ready',
  media_ready: true,
};

describe('ImageSettingsPanel stub provider warnings', () => {
  beforeEach(() => {
    mockUseApiData.mockReturnValue({
      data: IMAGE_DATA,
      loading: false,
      error: null,
      apiError: null,
      isDemoData: false,
      refetch: jest.fn(),
    } as ReturnType<typeof useApiData<ImageSettingsResponse>>);
  });

  it('does not show stub warning for wired mock provider', () => {
    render(<ImageSettingsPanel />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('docs/IMAGE_SETUP.md')).toBeInTheDocument();
  });

  it('shows stub warning when selecting an unwired image provider', async () => {
    const user = userEvent.setup();
    render(<ImageSettingsPanel />);

    await user.selectOptions(screen.getByRole('combobox'), 'imagen');

    expect(screen.getByRole('alert')).toHaveTextContent(STUB_WARNING);
  });
});

describe('VideoSettingsPanel stub provider warnings', () => {
  beforeEach(() => {
    mockUseApiData.mockReturnValue({
      data: VIDEO_DATA,
      loading: false,
      error: null,
      apiError: null,
      isDemoData: false,
      refetch: jest.fn(),
    } as ReturnType<typeof useApiData<VideoSettingsResponse>>);
  });

  it('does not show stub warning for wired mock provider', () => {
    render(<VideoSettingsPanel />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('docs/VIDEO_SETUP.md')).toBeInTheDocument();
  });

  it('shows stub warning when selecting an unwired video provider', async () => {
    const user = userEvent.setup();
    render(<VideoSettingsPanel />);

    await user.selectOptions(screen.getByRole('combobox'), 'veo');

    expect(screen.getByRole('alert')).toHaveTextContent(STUB_WARNING);
  });
});