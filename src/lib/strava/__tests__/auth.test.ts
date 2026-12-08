/** @jest-environment node */
import { kv } from '@vercel/kv';
import { getAccessToken, refreshStravaToken } from '../auth';

jest.mock('@vercel/kv', () => ({
  kv: {
    get: jest.fn(),
    set: jest.fn(),
  },
}));

const mockKv = kv as jest.Mocked<typeof kv>;
const fetchMock = jest.fn();

function stravaResponse(body: Record<string, unknown>) {
  return { ok: true, json: async () => body } as unknown as Response;
}

function sentRefreshToken(): string | null {
  const [, init] = fetchMock.mock.calls[0];
  return new URLSearchParams(init.body as string).get('refresh_token');
}

describe('strava/auth', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      STRAVA_CLIENT_ID: 'id',
      STRAVA_CLIENT_SECRET: 'secret',
      STRAVA_REFRESH_TOKEN: 'env-refresh',
    };
    global.fetch = fetchMock;
    fetchMock.mockResolvedValue(
      stravaResponse({
        access_token: 'new-access',
        refresh_token: 'rotated-refresh',
        expires_at: 2_000_000_000,
      })
    );
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.resetAllMocks();
  });

  describe('refreshStravaToken', () => {
    it('uses the refresh token stored in KV over the env one', async () => {
      mockKv.get.mockResolvedValueOnce({
        access_token: 'old-access',
        refresh_token: 'kv-refresh',
        expires_at: 0,
      });

      await refreshStravaToken();

      expect(sentRefreshToken()).toBe('kv-refresh');
    });

    it('falls back to the env refresh token when KV has none', async () => {
      mockKv.get.mockResolvedValueOnce(null);

      await refreshStravaToken();

      expect(sentRefreshToken()).toBe('env-refresh');
    });

    it('falls back to the env refresh token when KV read fails', async () => {
      mockKv.get.mockRejectedValueOnce(new Error('kv down'));

      await refreshStravaToken();

      expect(sentRefreshToken()).toBe('env-refresh');
    });

    it('persists the rotated refresh token Strava returns', async () => {
      mockKv.get.mockResolvedValueOnce(null);

      const token = await refreshStravaToken();

      expect(token).toBe('new-access');
      expect(mockKv.set).toHaveBeenCalledWith('strava_token', {
        access_token: 'new-access',
        refresh_token: 'rotated-refresh',
        expires_at: 2_000_000_000,
      });
    });

    it('retries with the env token when Strava rejects the stored one', async () => {
      // After revoking and re-authorizing the app, KV still holds the dead
      // refresh token while env holds the new one.
      jest.spyOn(console, 'error').mockImplementation(() => {});
      mockKv.get.mockResolvedValueOnce({
        access_token: 'old-access',
        refresh_token: 'revoked-refresh',
        expires_at: 0,
      });
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 400,
        text: async () => 'invalid refresh token',
      } as unknown as Response);

      const token = await refreshStravaToken();

      expect(token).toBe('new-access');
      const sent = fetchMock.mock.calls.map(([, init]) =>
        new URLSearchParams(init.body as string).get('refresh_token')
      );
      expect(sent).toEqual(['revoked-refresh', 'env-refresh']);
    });

    it('keeps the refresh token it used when Strava omits one', async () => {
      mockKv.get.mockResolvedValueOnce({
        access_token: 'old-access',
        refresh_token: 'kv-refresh',
        expires_at: 0,
      });
      fetchMock.mockResolvedValueOnce(
        stravaResponse({ access_token: 'new-access', expires_at: 1 })
      );

      await refreshStravaToken();

      expect(mockKv.set).toHaveBeenCalledWith(
        'strava_token',
        expect.objectContaining({ refresh_token: 'kv-refresh' })
      );
    });
  });

  describe('getAccessToken', () => {
    it('returns the cached access token while it is still valid', async () => {
      mockKv.get.mockResolvedValueOnce({
        access_token: 'cached-access',
        refresh_token: 'kv-refresh',
        expires_at: Math.floor(Date.now() / 1000) + 3600,
      });

      await expect(getAccessToken()).resolves.toBe('cached-access');
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('refreshes with the stored refresh token once the access token expires', async () => {
      const expired = {
        access_token: 'stale-access',
        refresh_token: 'kv-refresh',
        expires_at: 0,
      };
      mockKv.get.mockResolvedValue(expired);

      await expect(getAccessToken()).resolves.toBe('new-access');
      expect(sentRefreshToken()).toBe('kv-refresh');
    });
  });
});
