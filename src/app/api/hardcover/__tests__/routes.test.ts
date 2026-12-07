/** @jest-environment node */
import {
  getCurrentlyReading,
  getRecentAudiobooks,
  getRecentBooks,
} from '@/lib/hardcover/service';
import { GET as getAudiobooksRoute } from '../audiobooks/route';
import { GET as getCurrentlyReadingRoute } from '../currently-reading/route';
import { GET as getReadBooksRoute } from '../read-books/route';

jest.mock('@/lib/hardcover/service', () => ({
  getCurrentlyReading: jest.fn(),
  getRecentBooks: jest.fn(),
  getRecentAudiobooks: jest.fn(),
}));

const routes = [
  ['currently-reading', getCurrentlyReadingRoute, getCurrentlyReading],
  ['read-books', getReadBooksRoute, getRecentBooks],
  ['audiobooks', getAudiobooksRoute, getRecentAudiobooks],
] as const;

describe.each(routes)('/api/hardcover/%s', (_name, route, service) => {
  const mockService = service as jest.Mock;

  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
    mockService.mockReset();
  });

  it('returns the books as JSON', async () => {
    mockService.mockResolvedValueOnce([{ title: 'The Hobbit' }]);

    const response = await route();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([{ title: 'The Hobbit' }]);
  });

  it('returns 503 without leaking error details when loading fails', async () => {
    mockService.mockRejectedValueOnce(new Error('HARDCOVER_API_TOKEN secret'));

    const response = await route();
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(JSON.stringify(body)).not.toContain('secret');
  });
});
