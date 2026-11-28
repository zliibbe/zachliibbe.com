import {
  toCurrentlyReadingBook,
  toFinishedBook,
  unwrapUserBooks,
} from '../mappers';
import type { HardcoverUserBook } from '../types';

function userBook(overrides: Partial<HardcoverUserBook> = {}) {
  return {
    rating: 4.5,
    updated_at: '2026-11-20T10:00:00Z',
    last_read_date: '2026-11-01',
    book: {
      title: 'Jayber Crow',
      slug: 'jayber-crow',
      pages: 384,
      image: { url: 'https://assets.hardcover.app/book.jpg' },
      contributions: [
        { contribution: 'Narrator', author: { name: 'Michael Kramer' } },
        { contribution: null, author: { name: 'Wendell Berry' } },
      ],
    },
    edition: {
      pages: 400,
      audio_seconds: null,
      reading_format_id: 1,
      image: null,
    },
    user_book_reads: [],
    ...overrides,
  } satisfies HardcoverUserBook;
}

describe('hardcover mappers', () => {
  describe('toFinishedBook', () => {
    it('maps title, primary author, cover, link, date and rating', () => {
      expect(toFinishedBook(userBook())).toEqual({
        title: 'Jayber Crow',
        author: 'Wendell Berry',
        coverImg: 'https://assets.hardcover.app/book.jpg',
        link: 'https://hardcover.app/books/jayber-crow',
        dateRead: '2026-11-01',
        rating: 4.5,
      });
    });

    it('prefers the edition cover over the book cover', () => {
      const result = toFinishedBook(
        userBook({
          edition: {
            pages: 1,
            audio_seconds: null,
            reading_format_id: 2,
            image: { url: 'https://assets.hardcover.app/audio.jpg' },
          },
        })
      );
      expect(result.coverImg).toBe('https://assets.hardcover.app/audio.jpg');
    });

    it('falls back to the first contributor and nulls when data is missing', () => {
      const base = userBook();
      const result = toFinishedBook({
        ...base,
        rating: null,
        last_read_date: null,
        edition: null,
        book: {
          ...base.book,
          slug: null,
          image: null,
          contributions: [
            { contribution: 'Editor', author: { name: 'Some Editor' } },
          ],
        },
      });
      expect(result).toMatchObject({
        author: 'Some Editor',
        coverImg: null,
        link: null,
        dateRead: null,
        rating: 0,
      });
    });

    it('prefers a contributor labelled "Author" over a foreword writer', () => {
      const base = userBook();
      const result = toFinishedBook({
        ...base,
        book: {
          ...base.book,
          contributions: [
            {
              contribution: 'Foreword',
              author: { name: 'Mr. Money Mustache' },
            },
            { contribution: 'Author', author: { name: 'J.L. Collins' } },
          ],
        },
      });
      expect(result.author).toBe('J.L. Collins');
    });

    it('collapses repeated spaces in author names', () => {
      const base = userBook();
      const result = toFinishedBook({
        ...base,
        book: {
          ...base.book,
          contributions: [
            { contribution: 'Author', author: { name: 'David   Epstein' } },
          ],
        },
      });
      expect(result.author).toBe('David Epstein');
    });

    it('uses "Unknown author" when there are no contributors', () => {
      const base = userBook();
      const result = toFinishedBook({
        ...base,
        book: { ...base.book, contributions: [] },
      });
      expect(result.author).toBe('Unknown author');
    });
  });

  describe('toCurrentlyReadingBook', () => {
    it('reports page progress against the read edition', () => {
      const result = toCurrentlyReadingBook(
        userBook({
          user_book_reads: [
            {
              progress_pages: 120,
              progress_seconds: null,
              started_at: '2026-11-10',
              finished_at: null,
              edition: { pages: 300, audio_seconds: null },
            },
          ],
        })
      );
      expect(result).toEqual({
        title: 'Jayber Crow',
        author: 'Wendell Berry',
        coverImg: 'https://assets.hardcover.app/book.jpg',
        link: 'https://hardcover.app/books/jayber-crow',
        currentPage: 120,
        totalPages: 300,
        lastUpdated: '2026-11-20T10:00:00Z',
        isPercentage: false,
      });
    });

    it('falls back to edition then book page counts', () => {
      const read = {
        progress_pages: 50,
        progress_seconds: null,
        started_at: null,
        finished_at: null,
        edition: null,
      };
      expect(
        toCurrentlyReadingBook(userBook({ user_book_reads: [read] })).totalPages
      ).toBe(400);
      expect(
        toCurrentlyReadingBook(
          userBook({ edition: null, user_book_reads: [read] })
        ).totalPages
      ).toBe(384);
    });

    it('reports audiobook progress as a percentage', () => {
      const result = toCurrentlyReadingBook(
        userBook({
          user_book_reads: [
            {
              progress_pages: null,
              progress_seconds: 3600,
              started_at: null,
              finished_at: null,
              edition: { pages: null, audio_seconds: 14400 },
            },
          ],
        })
      );
      expect(result).toMatchObject({
        currentPage: 25,
        totalPages: 100,
        isPercentage: true,
      });
    });

    it('returns null progress when there is no read record', () => {
      const result = toCurrentlyReadingBook(userBook());
      expect(result).toMatchObject({
        currentPage: null,
        totalPages: 400,
        isPercentage: false,
      });
    });
  });

  describe('unwrapUserBooks', () => {
    it('reads user_books from an array-shaped me', () => {
      const books = [userBook()];
      expect(unwrapUserBooks({ me: [{ user_books: books }] })).toBe(books);
    });

    it('reads user_books from an object-shaped me', () => {
      const books = [userBook()];
      expect(unwrapUserBooks({ me: { user_books: books } })).toBe(books);
    });

    it('returns an empty list when me is missing', () => {
      expect(unwrapUserBooks({ me: [] })).toEqual([]);
    });
  });
});
