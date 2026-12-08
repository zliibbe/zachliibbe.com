import type { Session } from 'next-auth';

// The one person allowed into private /me pages.
export const OWNER_EMAIL = 'zliibbe@gmail.com';

export function isOwnerSession(session: Session | null): boolean {
  return session?.user?.email === OWNER_EMAIL;
}
