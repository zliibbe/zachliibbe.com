import { cachedWithFallback } from './cache';
import { queryHardcover } from './client';
import {
  type MeResponse,
  toCurrentlyReadingBook,
  toFinishedBook,
  unwrapUserBooks,
} from './mappers';
import {
  CURRENTLY_READING_QUERY,
  RECENT_AUDIOBOOKS_QUERY,
  RECENT_BOOKS_QUERY,
} from './queries';
import type { CurrentlyReadingBook, FinishedBook } from './types';

async function fetchUserBooks(query: string) {
  const data = await queryHardcover<MeResponse>(query);
  return unwrapUserBooks(data);
}

export function getCurrentlyReading(): Promise<CurrentlyReadingBook[]> {
  return cachedWithFallback('hardcover:currently_reading', async () =>
    (await fetchUserBooks(CURRENTLY_READING_QUERY)).map(toCurrentlyReadingBook)
  );
}

export function getRecentBooks(): Promise<FinishedBook[]> {
  return cachedWithFallback('hardcover:read_books', async () =>
    (await fetchUserBooks(RECENT_BOOKS_QUERY)).map(toFinishedBook)
  );
}

export function getRecentAudiobooks(): Promise<FinishedBook[]> {
  return cachedWithFallback('hardcover:audiobooks', async () =>
    (await fetchUserBooks(RECENT_AUDIOBOOKS_QUERY)).map(toFinishedBook)
  );
}
