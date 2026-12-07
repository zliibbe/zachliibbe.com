import { type NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Only book covers from Hardcover are proxied. Anything else would let
// anyone serve arbitrary files from this domain or reach internal addresses.
const ALLOWED_IMAGE_HOSTS = new Set(['assets.hardcover.app']);

// Raster formats only: an SVG can carry scripts that would run on this origin
const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

function mediaType(contentTypeHeader: string | null): string {
  const [type = ''] = (contentTypeHeader ?? '').split(';');
  return type.trim().toLowerCase();
}

function allowedImageUrl(raw: string | null): URL | null {
  if (!raw || !URL.canParse(raw)) {
    return null;
  }
  const url = new URL(raw);
  const allowed =
    url.protocol === 'https:' && ALLOWED_IMAGE_HOSTS.has(url.hostname);
  return allowed ? url : null;
}

export async function GET(request: NextRequest) {
  const imageUrl = allowedImageUrl(request.nextUrl.searchParams.get('url'));
  if (!imageUrl) {
    return new NextResponse('Image URL is missing or not allowed', {
      status: 400,
    });
  }

  try {
    // Refuse redirects so an allowed URL can't bounce to another host
    const response = await fetch(imageUrl.toString(), { redirect: 'error' });

    if (!response.ok) {
      console.error(`Failed to fetch image: ${response.status}`);
      return new NextResponse('Failed to fetch image', {
        status: response.status,
      });
    }

    const contentType = mediaType(response.headers.get('content-type'));
    if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
      console.error(`Image proxy refused content type: ${contentType}`);
      return new NextResponse('Upstream response is not an allowed image', {
        status: 502,
      });
    }

    return new NextResponse(await response.arrayBuffer(), {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400', // Cache for 24 hours
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
      },
    });
  } catch (error) {
    console.error('Image proxy error:', error);
    return new NextResponse('Error proxying image', { status: 502 });
  }
}
