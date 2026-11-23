import { booksResponse } from '@/lib/hardcover/respond';
import { getRecentAudiobooks } from '@/lib/hardcover/service';

export const dynamic = 'force-dynamic';

export function GET() {
  return booksResponse('recent audiobooks', getRecentAudiobooks);
}
