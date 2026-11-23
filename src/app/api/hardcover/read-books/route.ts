import { booksResponse } from '@/lib/hardcover/respond';
import { getRecentBooks } from '@/lib/hardcover/service';

export const dynamic = 'force-dynamic';

export function GET() {
  return booksResponse('recent books', getRecentBooks);
}
