import { booksResponse } from '@/lib/hardcover/respond';
import { getCurrentlyReading } from '@/lib/hardcover/service';

export const dynamic = 'force-dynamic';

export function GET() {
  return booksResponse('currently reading books', getCurrentlyReading);
}
