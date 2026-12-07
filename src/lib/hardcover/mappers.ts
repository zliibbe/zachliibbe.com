import type {
  CurrentlyReadingBook,
  FinishedBook,
  HardcoverBook,
  HardcoverUserBook,
  HardcoverUserBookRead,
} from './types';

const BOOK_URL_BASE = 'https://hardcover.app/books/';
const UNKNOWN_AUTHOR = 'Unknown author';

// Hardcover labels main authors either "Author" or leaves the role empty
const PRIMARY_ROLES: (string | null)[] = [null, 'Author'];

function primaryAuthor(book: HardcoverBook): string {
  const author =
    book.contributions.find(
      c => PRIMARY_ROLES.includes(c.contribution) && c.author
    ) ?? book.contributions.find(c => c.author);
  const name = author?.author?.name?.replace(/\s+/g, ' ').trim();
  return name || UNKNOWN_AUTHOR;
}

function coverUrl(userBook: HardcoverUserBook): string | null {
  return userBook.edition?.image?.url ?? userBook.book.image?.url ?? null;
}

function bookLink(book: HardcoverBook): string | null {
  return book.slug ? `${BOOK_URL_BASE}${book.slug}` : null;
}

function latestRead(userBook: HardcoverUserBook): HardcoverUserBookRead | null {
  return userBook.user_book_reads?.[0] ?? null;
}

type Progress = Pick<
  CurrentlyReadingBook,
  'currentPage' | 'totalPages' | 'isPercentage'
>;

function audioProgress(read: HardcoverUserBookRead): Progress | null {
  const totalSeconds = read.edition?.audio_seconds;
  if (read.progress_seconds == null || !totalSeconds) return null;
  return {
    currentPage: Math.round((read.progress_seconds / totalSeconds) * 100),
    totalPages: 100,
    isPercentage: true,
  };
}

function pageProgress(
  userBook: HardcoverUserBook,
  read: HardcoverUserBookRead | null
): Progress {
  return {
    currentPage: read?.progress_pages ?? null,
    totalPages:
      read?.edition?.pages ??
      userBook.edition?.pages ??
      userBook.book.pages ??
      null,
    isPercentage: false,
  };
}

function readingProgress(userBook: HardcoverUserBook): Progress {
  const read = latestRead(userBook);
  return (read && audioProgress(read)) ?? pageProgress(userBook, read);
}

export function toCurrentlyReadingBook(
  userBook: HardcoverUserBook
): CurrentlyReadingBook {
  return {
    title: userBook.book.title,
    author: primaryAuthor(userBook.book),
    coverImg: coverUrl(userBook),
    link: bookLink(userBook.book),
    ...readingProgress(userBook),
    lastUpdated: userBook.updated_at,
  };
}

export function toFinishedBook(userBook: HardcoverUserBook): FinishedBook {
  return {
    title: userBook.book.title,
    author: primaryAuthor(userBook.book),
    coverImg: coverUrl(userBook),
    link: bookLink(userBook.book),
    dateRead: userBook.last_read_date,
    rating: userBook.rating ?? 0,
  };
}

type MeUserBooks = { user_books: HardcoverUserBook[] };

export interface MeResponse {
  me: MeUserBooks[] | MeUserBooks | null;
}

export function unwrapUserBooks(data: MeResponse): HardcoverUserBook[] {
  const me = Array.isArray(data.me) ? data.me[0] : data.me;
  return me?.user_books ?? [];
}
