/** @jest-environment node */
import { cachedWithFallback } from '../cache';
import { queryHardcover } from '../client';
import {
  CURRENTLY_READING_QUERY,
  RECENT_AUDIOBOOKS_QUERY,
  RECENT_BOOKS_QUERY,
} from '../queries';
import {
  getCurrentlyReading,
  getRecentAudiobooks,
  getRecentBooks,
} from '../service';

jest.mock('../client', () => ({ queryHardcover: jest.fn() }));
jest.mock('../cache', () => ({
  cachedWithFallback: jest.fn((_key: string, loader: () => unknown) =>
    loader()
  ),
}));

const mockQuery = queryHardcover as jest.MockedFunction<typeof queryHardcover>;
const mockCache = cachedWithFallback as jest.MockedFunction<
  typeof cachedWithFallback
>;

const userBook = {
  rating: 5,
  updated_at: '2026-11-20T10:00:00Z',
  last_read_date: '2026-11-01',
  book: {
    title: 'The Hobbit',
    slug: 'the-hobbit',
    pages: 300,
    image: { url: 'https://assets.hardcover.app/hobbit.jpg' },
    contributions: [{ contribution: null, author: { name: 'J.R.R. Tolkien' } }],
  },
  edition: null,
};

describe('hardcover service', () => {
  beforeEach(() => {
    mockQuery.mockResolvedValue({ me: [{ user_books: [userBook] }] });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('getCurrentlyReading caches under its own key and maps progress', async () => {
    const books = await getCurrentlyReading();

    expect(mockCache).toHaveBeenCalledWith(
      'hardcover:currently_reading',
      expect.any(Function)
    );
    expect(mockQuery).toHaveBeenCalledWith(CURRENTLY_READING_QUERY);
    expect(books[0]).toMatchObject({ title: 'The Hobbit', totalPages: 300 });
  });

  it('getRecentBooks queries finished print and ebook reads', async () => {
    const books = await getRecentBooks();

    expect(mockCache).toHaveBeenCalledWith(
      'hardcover:read_books',
      expect.any(Function)
    );
    expect(mockQuery).toHaveBeenCalledWith(RECENT_BOOKS_QUERY);
    expect(books[0]).toMatchObject({ title: 'The Hobbit', rating: 5 });
  });

  it('getRecentAudiobooks queries finished audio reads', async () => {
    await getRecentAudiobooks();

    expect(mockCache).toHaveBeenCalledWith(
      'hardcover:audiobooks',
      expect.any(Function)
    );
    expect(mockQuery).toHaveBeenCalledWith(RECENT_AUDIOBOOKS_QUERY);
  });
});
