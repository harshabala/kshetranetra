import { getWebSocketTicketUrl } from '@/lib/auth';
import { fetchApi } from '@/lib/api';

jest.mock('@/lib/api', () => ({ fetchApi: jest.fn() }));

const mockFetchApi = fetchApi as jest.MockedFunction<typeof fetchApi>;

describe('getWebSocketTicketUrl', () => {
  beforeEach(() => {
    mockFetchApi.mockReset();
    localStorage.setItem('kshetra_token', 'long-lived-jwt-must-not-leak');
  });

  afterEach(() => localStorage.clear());

  it('uses a single-use ticket and never puts the JWT in the socket URL', async () => {
    mockFetchApi.mockResolvedValueOnce({ ticket: 'tkt/+=', expires_in: 30 });

    const url = await getWebSocketTicketUrl('/ws/wargame/abc');

    expect(mockFetchApi).toHaveBeenCalledWith('/api/auth/ws-ticket', { method: 'POST' });
    expect(url).toMatch(/\/ws\/wargame\/abc\?ticket=tkt%2F%2B%3D$/);
    expect(url).not.toContain('token=');
    expect(url).not.toContain('long-lived-jwt');
  });

  it('propagates ticket failures so callers can fall back', async () => {
    mockFetchApi.mockRejectedValueOnce(new Error('offline'));
    await expect(getWebSocketTicketUrl('/ws/alerts')).rejects.toThrow('offline');
  });
});
