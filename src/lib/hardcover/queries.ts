// GraphQL queries against the token owner's library (`me`), so no user id is needed.
// Each top-level field counts toward Hardcover's rate limit, so keep one per query.

const AUDIO_FORMAT_ID = 2;
// Hardcover privacy_settings: 1 Public, 2 Followers only, 3 Private.
// The site is public, so only books marked Public are shown.
const PUBLIC_PRIVACY_SETTING_ID = 1;
const PUBLIC_ONLY = `privacy_setting_id: {_eq: ${PUBLIC_PRIVACY_SETTING_ID}}`;
export const RECENT_BOOKS_LIMIT = 5;

const BOOK_FIELDS = `
  book {
    title
    slug
    pages
    image { url }
    contributions { contribution author { name } }
  }
  edition { pages audio_seconds reading_format_id image { url } }
`;

export const CURRENTLY_READING_QUERY = `
query CurrentlyReading {
  me {
    user_books(where: {status_id: {_eq: 2}, ${PUBLIC_ONLY}}, order_by: {updated_at: desc}) {
      rating
      updated_at
      last_read_date
      ${BOOK_FIELDS}
      user_book_reads(where: {finished_at: {_is_null: true}}, order_by: {id: desc}, limit: 1) {
        progress_pages
        progress_seconds
        started_at
        finished_at
        edition { pages audio_seconds }
      }
    }
  }
}`;

function finishedBooksQuery(name: string, formatFilter: string): string {
  return `
query ${name} {
  me {
    user_books(
      where: {status_id: {_eq: 3}, ${PUBLIC_ONLY}, ${formatFilter}}
      order_by: {last_read_date: desc_nulls_last}
      limit: ${RECENT_BOOKS_LIMIT}
    ) {
      rating
      updated_at
      last_read_date
      ${BOOK_FIELDS}
    }
  }
}`;
}

// Most listens were imported from Goodreads with print editions, so the
// "Audiobooks" list (from the Goodreads shelf) also marks a book as a listen.
const AUDIOBOOKS_LIST_SLUG = 'audiobooks';
const HARDCOVER_USERNAME = 'zachliibbe';

const IS_LISTEN = `{_or: [
  {edition: {reading_format_id: {_eq: ${AUDIO_FORMAT_ID}}}},
  {book: {list_books: {list: {slug: {_eq: "${AUDIOBOOKS_LIST_SLUG}"}, user: {username: {_eq: "${HARDCOVER_USERNAME}"}}}}}}
]}`;

export const RECENT_BOOKS_QUERY = finishedBooksQuery(
  'RecentBooks',
  `_not: ${IS_LISTEN}`
);

export const RECENT_AUDIOBOOKS_QUERY = finishedBooksQuery(
  'RecentAudiobooks',
  `_and: [${IS_LISTEN}]`
);
