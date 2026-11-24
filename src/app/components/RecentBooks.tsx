import Image from 'next/image';
import { useState } from 'react';
import { formatDate } from '@/app/utils/index';
import { useFinishedBooks } from '../hooks/useFinishedBooks';
import styles from '../live-feed/LiveFeed.module.css';
import StarRating from './StarRating';

const NO_COVER = '/images/no-cover.png';

interface RecentBooksProps {
  onLoadingChange?: (isLoading: boolean) => void;
}

export default function RecentBooks({ onLoadingChange }: RecentBooksProps) {
  const { books, loading, error } = useFinishedBooks(
    '/api/hardcover/read-books',
    onLoadingChange
  );
  const [brokenCovers, setBrokenCovers] = useState<Set<string>>(new Set());

  const markCoverBroken = (key: string) =>
    setBrokenCovers(previous => new Set(previous).add(key));

  if (loading) {
    return <p className={styles.loadingText}>Loading recent books...</p>;
  }

  if (error) {
    return <p className={styles.emptyText}>Could not load recent books.</p>;
  }

  if (books.length === 0) {
    return <p className={styles.emptyText}>No finished books yet.</p>;
  }

  return (
    <div className={styles.bookGrid}>
      {books.map(book => {
        const key = `${book.title}||${book.author}`;
        const cover =
          book.coverImg && !brokenCovers.has(key) ? book.coverImg : NO_COVER;

        return (
          <div key={key} className={styles.bookCard}>
            <a
              href={book.link || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.bookLinkWrapper}
            >
              <div className={styles.bookCoverContainer}>
                <Image
                  src={cover}
                  alt={`Cover of ${book.title}`}
                  className={styles.bookCover}
                  width={100}
                  height={150}
                  onError={() => markCoverBroken(key)}
                />
              </div>

              <div className={styles.bookContent}>
                <h3 className={styles.bookTitle}>{book.title}</h3>
                <p className={styles.bookAuthor}>{book.author}</p>
              </div>
            </a>

            <div className={styles.bookMeta}>
              {book.rating > 0 && <StarRating rating={book.rating} />}
              {book.dateRead && (
                <p className={styles.bookDate}>
                  Finished: {formatDate(book.dateRead)}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
