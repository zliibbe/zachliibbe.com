/** @jest-environment node */
import { kv } from '@vercel/kv';
import { getPublicSummary } from '../store';

jest.mock('@vercel/kv', () => ({
  kv: { get: jest.fn() },
}));

const mockKv = kv as jest.Mocked<typeof kv>;

describe('athlete/store', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  it('reads the goal race from athlete:race:goal', async () => {
    mockKv.get.mockResolvedValueOnce({
      name: 'Colorado Springs Marathon',
      date: '2027-10-02',
    });

    const summary = await getPublicSummary();

    expect(mockKv.get).toHaveBeenCalledWith('athlete:race:goal');
    expect(summary.race).toEqual({
      name: 'Colorado Springs Marathon',
      date: '2027-10-02',
    });
  });

  it('copies only allow-listed race fields', async () => {
    mockKv.get.mockResolvedValueOnce({
      name: 'Colorado Springs Marathon',
      date: '2027-10-02',
      url: 'https://example.com/race',
      goals: { a: 'sub-3:30' },
      worries: 'altitude',
    });

    const summary = await getPublicSummary();

    expect(summary.race).toEqual({
      name: 'Colorado Springs Marathon',
      date: '2027-10-02',
      url: 'https://example.com/race',
    });
  });

  it('returns an empty summary when no race is stored', async () => {
    mockKv.get.mockResolvedValueOnce(null);

    await expect(getPublicSummary()).resolves.toEqual({
      race: null,
      phase: null,
    });
  });

  it('returns an empty summary when KV fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockKv.get.mockRejectedValueOnce(new Error('kv down'));

    await expect(getPublicSummary()).resolves.toEqual({
      race: null,
      phase: null,
    });
  });
});
