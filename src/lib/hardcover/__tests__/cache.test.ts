/** @jest-environment node */
import { kv } from '@vercel/kv';
import { CACHE_TTL_SECONDS, cachedWithFallback } from '../cache';

jest.mock('@vercel/kv', () => ({
  kv: {
    get: jest.fn(),
    set: jest.fn(),
  },
}));

const mockKv = kv as jest.Mocked<typeof kv>;

describe('cachedWithFallback', () => {
  beforeEach(() => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it('returns fresh cached data without calling the loader', async () => {
    mockKv.get.mockResolvedValueOnce(['cached']);
    const loader = jest.fn();

    const result = await cachedWithFallback('books', loader);

    expect(result).toEqual(['cached']);
    expect(mockKv.get).toHaveBeenCalledWith('books');
    expect(loader).not.toHaveBeenCalled();
  });

  it('loads live data and stores both the short-lived and last-good copies', async () => {
    mockKv.get.mockResolvedValueOnce(null);
    const loader = jest.fn().mockResolvedValue(['live']);

    const result = await cachedWithFallback('books', loader);

    expect(result).toEqual(['live']);
    expect(mockKv.set).toHaveBeenCalledWith('books', ['live'], {
      ex: CACHE_TTL_SECONDS,
    });
    expect(mockKv.set).toHaveBeenCalledWith('books:last_good', ['live']);
  });

  it('serves the last-good copy when the loader fails', async () => {
    mockKv.get.mockResolvedValueOnce(null).mockResolvedValueOnce(['old']);
    const loader = jest.fn().mockRejectedValue(new Error('Hardcover HTTP 500'));

    const result = await cachedWithFallback('books', loader);

    expect(result).toEqual(['old']);
    expect(mockKv.get).toHaveBeenLastCalledWith('books:last_good');
  });

  it('rethrows when the loader fails and there is no last-good copy', async () => {
    mockKv.get.mockResolvedValue(null);
    const loader = jest.fn().mockRejectedValue(new Error('Hardcover HTTP 500'));

    await expect(cachedWithFallback('books', loader)).rejects.toThrow(
      'Hardcover HTTP 500'
    );
  });

  it('still loads live data when KV is unavailable', async () => {
    mockKv.get.mockRejectedValue(new Error('KV down'));
    mockKv.set.mockRejectedValue(new Error('KV down'));
    const loader = jest.fn().mockResolvedValue(['live']);

    const result = await cachedWithFallback('books', loader);

    expect(result).toEqual(['live']);
  });
});
