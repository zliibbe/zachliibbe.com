'use client';

import type React from 'react';
import { useEffect, useState } from 'react';
import { getTimeAgo } from '@/app/utils/index';
import type { CurrentlyReadingBook } from '@/lib/hardcover/types';
import styles from './CurrentlyReading.module.css';
import footerStyles from './Footer.module.css';

export default function CurrentlyReading() {
  const [books, setBooks] = useState<CurrentlyReadingBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function fetchBooks() {
      try {
        const response = await fetch('/api/hardcover/currently-reading', {
          headers: { 'Cache-Control': 'no-cache' },
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data: unknown = await response.json();
        setBooks(Array.isArray(data) ? (data as CurrentlyReadingBook[]) : []);
      } catch (err) {
        console.error('Error fetching currently reading books:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    }

    fetchBooks();
  }, []);

  if (loading)
    return (
      <span className={footerStyles.loadingText}>Loading reading list...</span>
    );
  if (error) {
    return <span>Reading progress is unavailable right now</span>;
  }
  if (books.length === 0) {
    return <span>No book currently being read</span>;
  }

  // Get the first book
  const currentBook = books[0];

  // console.log("currentBook:", currentBook);

  // Create inline style for cover image if available
  const coverImageStyle = currentBook?.coverImg
    ? ({
        '--cover-image': `url(${currentBook.coverImg})`,
      } as React.CSSProperties)
    : undefined;

  // Handle mobile touch: first tap shows cover, second tap follows link
  const handleTouchStart = (e: React.TouchEvent<HTMLAnchorElement>) => {
    const target = e.currentTarget;
    const showCoverClass = styles.showCover || 'showCover';
    const isShowingCover = target.classList.contains(showCoverClass);

    if (!isShowingCover) {
      e.preventDefault();
      target.classList.add(showCoverClass);

      // Hide cover after 3 seconds of inactivity
      setTimeout(() => {
        target.classList.remove(showCoverClass);
      }, 3000);
    }
    // If already showing cover, let the link work normally (second tap)
  };

  return (
    <>
      Currently reading{' '}
      {currentBook?.link ? (
        <a
          href={currentBook.link}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.bookTitle}
          style={coverImageStyle}
          onTouchStart={handleTouchStart}
        >
          <strong>{currentBook?.title}</strong>
        </a>
      ) : (
        <strong className={styles.bookTitle} style={coverImageStyle}>
          {currentBook?.title}
        </strong>
      )}
      {currentBook?.author && <span> by {currentBook.author}</span>}
      {currentBook?.currentPage && currentBook?.totalPages && (
        <span className={styles.readingProgress}>
          {currentBook?.isPercentage
            ? ` (${currentBook?.currentPage}% complete`
            : ` (on page ${currentBook?.currentPage}/${currentBook?.totalPages}`}
          {currentBook?.lastUpdated &&
            ` ${getTimeAgo(currentBook.lastUpdated)}`}
          {')'}
        </span>
      )}
    </>
  );
}
