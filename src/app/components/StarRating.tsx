import { FaStar, FaStarHalf } from 'react-icons/fa6';
import styles from '../live-feed/LiveFeed.module.css';

const MAX_STARS = 5;

type StarKind = 'full' | 'half' | 'empty';

function starKinds(rating: number): StarKind[] {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;
  const halfStars = hasHalfStar ? 1 : 0;
  const emptyStars = MAX_STARS - fullStars - halfStars;

  return [
    ...Array<StarKind>(fullStars).fill('full'),
    ...Array<StarKind>(halfStars).fill('half'),
    ...Array<StarKind>(emptyStars).fill('empty'),
  ];
}

export default function StarRating({ rating }: { rating: number }) {
  return (
    <div className={styles.rating}>
      {starKinds(rating).map((kind, position) => {
        const key = `${position}-${kind}`;
        if (kind === 'half') {
          return <FaStarHalf key={key} className={styles.starIcon} />;
        }
        const emptyClass = kind === 'empty' ? ` ${styles.starEmpty}` : '';
        return (
          <FaStar key={key} className={`${styles.starIcon}${emptyClass}`} />
        );
      })}
    </div>
  );
}
