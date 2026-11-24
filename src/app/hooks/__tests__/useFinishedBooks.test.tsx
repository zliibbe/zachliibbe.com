import { renderHook, waitFor } from '@testing-library/react';
import { useFinishedBooks } from '../useFinishedBooks';

const fetchMock = jest.fn();

const book = {
  title: 'The Hobbit',
  author: 'J.R.R. Tolkien',
  coverImg: 'https://assets.hardcover.app/hobbit.jpg',
  link: 'https://hardcover.app/books/the-hobbit',
  dateRead: '2026-11-01',
  rating: 5,
};

describe('useFinishedBooks', () => {
  beforeEach(() => {
    global.fetch = fetchMock;
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  it('loads books and routes covers through the image proxy', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => [book] });

    const { result } = renderHook(() =>
      useFinishedBooks('/api/hardcover/read-books')
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/hardcover/read-books',
      expect.anything()
    );
    expect(result.current.error).toBeNull();
    expect(result.current.books[0]?.coverImg).toBe(
      `/api/utils/image-proxy?url=${encodeURIComponent(book.coverImg)}`
    );
  });

  it('treats an empty list as no books, not an error', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => [] });

    const { result } = renderHook(() =>
      useFinishedBooks('/api/hardcover/audiobooks')
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.books).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('reports an error when the API responds with a failure', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 503 });
    const onLoadingChange = jest.fn();

    const { result } = renderHook(() =>
      useFinishedBooks('/api/hardcover/read-books', onLoadingChange)
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('HTTP 503');
    expect(onLoadingChange).toHaveBeenLastCalledWith(false);
  });
});
