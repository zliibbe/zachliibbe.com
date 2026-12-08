import { isOwnerSession, OWNER_EMAIL } from '../owner';

describe('owner', () => {
  it('is true for a session signed in as the owner', () => {
    expect(isOwnerSession({ user: { email: OWNER_EMAIL }, expires: '' })).toBe(
      true
    );
  });

  it('is false for any other email', () => {
    expect(
      isOwnerSession({ user: { email: 'someone@example.com' }, expires: '' })
    ).toBe(false);
  });

  it('is false with no session', () => {
    expect(isOwnerSession(null)).toBe(false);
  });

  it('is false for a session without an email', () => {
    expect(isOwnerSession({ user: {}, expires: '' })).toBe(false);
  });
});
