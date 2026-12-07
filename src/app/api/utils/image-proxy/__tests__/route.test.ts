/** @jest-environment node */
import { NextRequest } from 'next/server';
import { GET } from '../route';

const COVER_URL = 'https://assets.hardcover.app/external_data/1/cover.jpeg';

function proxyRequest(target?: string): NextRequest {
  const query =
    target === undefined ? '' : `?url=${encodeURIComponent(target)}`;
  return new NextRequest(`http://localhost/api/utils/image-proxy${query}`);
}

function imageResponse(contentType = 'image/jpeg'): Response {
  return new Response(new Uint8Array([1, 2, 3]), {
    status: 200,
    headers: { 'content-type': contentType },
  });
}

describe('/api/utils/image-proxy', () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    global.fetch = fetchMock;
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    fetchMock.mockReset();
    jest.restoreAllMocks();
  });

  it('serves a Hardcover cover', async () => {
    fetchMock.mockResolvedValue(imageResponse());

    const response = await GET(proxyRequest(COVER_URL));

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/jpeg');
    expect(fetchMock).toHaveBeenCalledWith(
      COVER_URL,
      expect.objectContaining({ redirect: 'error' })
    );
  });

  it('rejects a missing url', async () => {
    const response = await GET(proxyRequest());

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['another host', 'https://example.com/cover.jpeg'],
    ['a look-alike host', 'https://assets.hardcover.app.evil.com/cover.jpeg'],
    ['plain http', 'http://assets.hardcover.app/cover.jpeg'],
    ['an internal address', 'http://169.254.169.254/latest/meta-data'],
    ['a malformed url', 'not a url'],
  ])('refuses %s without fetching it', async (_name, target) => {
    const response = await GET(proxyRequest(target));

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['html', 'text/html'],
    ['an svg, which can carry scripts', 'image/svg+xml'],
    ['a missing type', ''],
  ])('refuses %s', async (_name, contentType) => {
    fetchMock.mockResolvedValue(imageResponse(contentType));

    const response = await GET(proxyRequest(COVER_URL));

    expect(response.status).toBe(502);
  });

  it('accepts a raster type with parameters', async () => {
    fetchMock.mockResolvedValue(imageResponse('image/webp; charset=binary'));

    const response = await GET(proxyRequest(COVER_URL));

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/webp');
  });

  it('tells browsers not to sniff or run the content', async () => {
    fetchMock.mockResolvedValue(imageResponse());

    const response = await GET(proxyRequest(COVER_URL));

    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('content-security-policy')).toBe(
      "default-src 'none'; sandbox"
    );
  });
});
