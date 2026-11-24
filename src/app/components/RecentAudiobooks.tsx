import Image from 'next/image';
import { PiHeadphones } from 'react-icons/pi';
import { formatDate } from '@/app/utils/index';
import { useFinishedBooks } from '../hooks/useFinishedBooks';
import styles from '../live-feed/LiveFeed.module.css';
import StarRating from './StarRating';

interface RecentAudiobooksProps {
  onLoadingChange?: (isLoading: boolean) => void;
}

export default function RecentAudiobooks({
  onLoadingChange,
}: RecentAudiobooksProps) {
  const { books, loading, error } = useFinishedBooks(
    '/api/hardcover/audiobooks',
    onLoadingChange
  );

  if (loading) {
    return <p className={styles.loadingText}>Loading recent audiobooks...</p>;
  }

  if (error) {
    return (
      <p className={styles.emptyText}>Could not load recent audiobooks.</p>
    );
  }

  if (books.length === 0) {
    return <p className={styles.emptyText}>No finished audiobooks yet.</p>;
  }

  return (
    <div className={styles.bookGrid}>
      {books.map(book => (
        <div key={`${book.title}||${book.author}`} className={styles.bookCard}>
          <a
            href={book.link || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.bookLinkWrapper}
          >
            <div className={styles.bookCoverContainer}>
              {book.coverImg ? (
                <div className={styles.coverWrapper}>
                  <Image
                    src={book.coverImg}
                    alt={`Cover of ${book.title}`}
                    className={styles.bookCover}
                    width={100}
                    height={150}
                  />
                  <div className={styles.audiobookIcon}>
                    <PiHeadphones />
                  </div>
                </div>
              ) : (
                <div className={styles.noCover}>
                  <PiHeadphones size={24} />
                  <span>No Cover</span>
                </div>
              )}
            </div>

            <div className={styles.bookContent}>
              <h3 className={styles.bookTitle}>{book.title}</h3>
              <p className={styles.bookAuthor}>{book.author}</p>
            </div>
          </a>

          <div className={styles.bookMeta}>
            {book.rating > 0 && <StarRating rating={book.rating} />}
            {book.dateRead && (
              <span className={styles.dateRead}>
                Finished: {formatDate(book.dateRead)}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
