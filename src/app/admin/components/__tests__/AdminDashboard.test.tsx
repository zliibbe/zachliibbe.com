import { render, screen } from '@testing-library/react';
import type { Session } from 'next-auth';
import AdminDashboard from '../AdminDashboard';

jest.mock('next-auth/react', () => ({
  signOut: jest.fn(),
}));

const session: Session = {
  user: { name: 'Admin', email: 'admin@example.com' },
  expires: '2099-01-01T00:00:00.000Z',
};

describe('AdminDashboard', () => {
  beforeEach(() => {
    (global.fetch as jest.Mock).mockReturnValue(new Promise(() => {}));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('links to the health dashboard', () => {
    render(<AdminDashboard session={session} />);
    const link = screen.getByRole('link', { name: /health dashboard/i });
    expect(link).toHaveAttribute('href', '/me/health');
  });
});
