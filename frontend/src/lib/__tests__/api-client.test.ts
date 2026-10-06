import { ApiError } from '@/lib/api-errors';
import { deleteApi, fetchApi, postApi, putApi } from '@/lib/api';

const mockFetch = jest.fn();
global.fetch = mockFetch;

beforeEach(() => {
  mockFetch.mockReset();
});

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: 'OK',
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

test('fetchApi returns JSON on success', async () => {
  mockFetch.mockResolvedValue(jsonResponse({ ok: true }));
  await expect(fetchApi('/api/health')).resolves.toEqual({ ok: true });
  expect(mockFetch).toHaveBeenCalledWith(
    expect.stringMatching(/\/api\/health$/),
    expect.objectContaining({ credentials: 'include', cache: 'no-store' })
  );
});

test('putApi and postApi parse empty 204 bodies', async () => {
  mockFetch.mockResolvedValue({
    ok: true,
    status: 204,
    statusText: 'No Content',
    json: async () => ({}),
    text: async () => '',
  });
  await expect(putApi('/api/x', { a: 1 })).resolves.toBeUndefined();
  await expect(postApi('/api/x', { a: 1 })).resolves.toBeUndefined();
  await expect(deleteApi('/api/x')).resolves.toBeUndefined();
});

test('fetchApi maps HTTP errors', async () => {
  mockFetch.mockResolvedValue({
    ok: false,
    status: 404,
    statusText: 'Not Found',
    json: async () => ({ detail: 'missing' }),
  });
  await expect(fetchApi('/api/missing')).rejects.toBeInstanceOf(ApiError);
});
