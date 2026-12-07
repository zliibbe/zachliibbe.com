import {
  CURRENTLY_READING_QUERY,
  RECENT_AUDIOBOOKS_QUERY,
  RECENT_BOOKS_QUERY,
} from '../queries';

const PUBLIC_ONLY_FILTER = 'privacy_setting_id: {_eq: 1}';

describe('book privacy', () => {
  it.each([
    ['currently reading', CURRENTLY_READING_QUERY],
    ['recent books', RECENT_BOOKS_QUERY],
    ['recent audiobooks', RECENT_AUDIOBOOKS_QUERY],
  ])('only returns public books for %s', (_name, query) => {
    expect(query).toContain(PUBLIC_ONLY_FILTER);
  });
});

const AUDIOBOOKS_LIST_FILTER =
  'list_books: {list: {slug: {_eq: "audiobooks"}, user: {username: {_eq: "zachliibbe"}}}}';

describe('finished books queries', () => {
  it('counts books on the Audiobooks list as listens', () => {
    expect(RECENT_AUDIOBOOKS_QUERY).toContain(AUDIOBOOKS_LIST_FILTER);
    expect(RECENT_AUDIOBOOKS_QUERY).toContain('reading_format_id: {_eq: 2}');
    expect(RECENT_AUDIOBOOKS_QUERY).not.toContain('_not:');
  });

  it('leaves listens out of the reading list', () => {
    expect(RECENT_BOOKS_QUERY).toContain(`_not: {_or:`);
    expect(RECENT_BOOKS_QUERY).toContain(AUDIOBOOKS_LIST_FILTER);
  });
});
