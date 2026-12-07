// Public Hardcover profile, linked from the footer, about and live feed pages
export const HARDCOVER_PROFILE_URL = 'https://hardcover.app/@zachliibbe';

export const HARDCOVER_SHELF_URLS = {
  currentlyReading: `${HARDCOVER_PROFILE_URL}/books/currently-reading`,
  read: `${HARDCOVER_PROFILE_URL}/books/read`,
  audiobooks: `${HARDCOVER_PROFILE_URL}/lists/audiobooks`,
} as const;
