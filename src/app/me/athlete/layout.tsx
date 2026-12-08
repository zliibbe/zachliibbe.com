import type { Metadata } from 'next';
import type React from 'react';

export const metadata: Metadata = {
  title: 'Athlete | Zach Liibbe',
  description: 'Training toward my next race.',
  // Public, but kept out of search until the page has real content.
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function AthleteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
