// Raw shapes returned by the Hardcover GraphQL API (only the fields we query)

export interface HardcoverImage {
  url: string | null;
}

export interface HardcoverContribution {
  contribution: string | null;
  author: { name: string } | null;
}

export interface HardcoverEdition {
  pages: number | null;
  audio_seconds: number | null;
  reading_format_id: number | null;
  image?: HardcoverImage | null;
}

export interface HardcoverBook {
  title: string;
  slug: string | null;
  pages: number | null;
  image: HardcoverImage | null;
  contributions: HardcoverContribution[];
}

export interface HardcoverUserBookRead {
  progress_pages: number | null;
  progress_seconds: number | null;
  started_at: string | null;
  finished_at: string | null;
  edition: Pick<HardcoverEdition, 'pages' | 'audio_seconds'> | null;
}

export interface HardcoverUserBook {
  rating: number | null;
  updated_at: string | null;
  last_read_date: string | null;
  book: HardcoverBook;
  edition: HardcoverEdition | null;
  user_book_reads?: HardcoverUserBookRead[];
}

// Shapes served by our API routes and consumed by the components

export interface CurrentlyReadingBook {
  title: string;
  author: string;
  coverImg: string | null;
  link: string | null;
  currentPage: number | null;
  totalPages: number | null;
  lastUpdated: string | null;
  isPercentage: boolean;
}

export interface FinishedBook {
  title: string;
  author: string;
  coverImg: string | null;
  link: string | null;
  dateRead: string | null;
  rating: number;
}
