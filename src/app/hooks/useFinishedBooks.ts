'use client';

import { useEffect, useState } from 'react';
import type { FinishedBook } from '@/lib/hardcover/types';

export function proxiedCover(url: string | null): string | null {
  return url ? `/api/utils/image-proxy?url=${encodeURIComponent(url)}` : null;
}

export function useFinishedBooks(
  endpoint: string,
  onLoadingChange?: (isLoading: boolean) => void
) {
  const [books, setBooks] = useState<FinishedBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      onLoadingChange?.(true);

      try {
        const response = await fetch(endpoint, {
          headers: { 'Cache-Control': 'no-cache' },
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const data: unknown = await response.json();
        const list = Array.isArray(data) ? (data as FinishedBook[]) : [];
        setBooks(
          list.map(book => ({ ...book, coverImg: proxiedCover(book.coverImg) }))
        );
        setError(null);
      } catch (err) {
        console.error(`Error fetching ${endpoint}:`, err);
        setError(err instanceof Error ? err.message : 'Failed to fetch');
      } finally {
        setLoading(false);
        onLoadingChange?.(false);
      }
    }

    load();
  }, [endpoint, onLoadingChange]);

  return { books, loading, error };
}
