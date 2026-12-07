/** @jest-environment node */
import { HARDCOVER_API_URL, queryHardcover } from '../client';

const fetchMock = jest.fn();

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

describe('queryHardcover', () => {
  const originalToken = process.env.HARDCOVER_API_TOKEN;

  beforeEach(() => {
    global.fetch = fetchMock;
    process.env.HARDCOVER_API_TOKEN = 'test-token';
  });

  afterEach(() => {
    fetchMock.mockReset();
    process.env.HARDCOVER_API_TOKEN = originalToken;
  });

  it('posts the query with a bearer token and returns data', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ data: { me: [] } }));

    const data = await queryHardcover('{ me { id } }');

    expect(data).toEqual({ me: [] });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(HARDCOVER_API_URL);
    expect(init.method).toBe('POST');
    expect(init.headers.authorization).toBe('Bearer test-token');
    expect(JSON.parse(init.body)).toEqual({ query: '{ me { id } }' });
  });

  it('does not double the Bearer prefix when the token already has it', async () => {
    process.env.HARDCOVER_API_TOKEN = 'Bearer test-token';
    fetchMock.mockResolvedValueOnce(jsonResponse({ data: {} }));

    await queryHardcover('{ me { id } }');

    expect(fetchMock.mock.calls[0][1].headers.authorization).toBe(
      'Bearer test-token'
    );
  });

  it('throws without calling the API when the token is missing', async () => {
    delete process.env.HARDCOVER_API_TOKEN;

    await expect(queryHardcover('{ me { id } }')).rejects.toThrow(
      'HARDCOVER_API_TOKEN is not set'
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws on HTTP errors', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, 401));

    await expect(queryHardcover('{ me { id } }')).rejects.toThrow(
      'Hardcover HTTP 401'
    );
  });

  it('throws on GraphQL errors', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ errors: [{ message: 'field not found' }] })
    );

    await expect(queryHardcover('{ me { id } }')).rejects.toThrow(
      'Hardcover GraphQL error: field not found'
    );
  });
});
