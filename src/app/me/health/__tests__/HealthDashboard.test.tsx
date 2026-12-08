import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ThemeProvider } from '@/app/context/ThemeContext';
import HealthDashboard from '../HealthDashboard';

jest.mock('@/app/components/Footer', () => ({
  __esModule: true,
  default: () => null,
}));

function renderDashboard() {
  return render(
    <ThemeProvider>
      <HealthDashboard />
    </ThemeProvider>
  );
}

function fetchedUrls(): string[] {
  return (global.fetch as jest.Mock).mock.calls.map(call => String(call[0]));
}

describe('HealthDashboard range picker', () => {
  beforeEach(() => {
    window.localStorage.clear();
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ latest: null, series: [], activities: [] }),
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('defaults to 7 days', async () => {
    renderDashboard();
    expect(screen.getByLabelText('Show')).toHaveValue('7d');
    await waitFor(() => {
      expect(fetchedUrls()).toContain('/api/me/health/sleep?range=7');
    });
  });

  it('refetches every series section and saves the choice when changed', async () => {
    renderDashboard();

    fireEvent.change(screen.getByLabelText('Show'), {
      target: { value: '30d' },
    });

    await waitFor(() => {
      expect(fetchedUrls()).toEqual(
        expect.arrayContaining([
          '/api/me/health/sleep?range=30',
          '/api/me/health/activity?range=30',
          '/api/me/health/training?range=30',
        ])
      );
    });
    expect(window.localStorage.getItem('health-range')).toBe('30d');
  });

  it('restores a saved range on load', async () => {
    window.localStorage.setItem('health-range', '3d');
    renderDashboard();

    await waitFor(() => {
      expect(screen.getByLabelText('Show')).toHaveValue('3d');
    });
  });

  it('ignores an invalid saved range', async () => {
    window.localStorage.setItem('health-range', 'bogus');
    renderDashboard();

    await waitFor(() => {
      expect(fetchedUrls()).toContain('/api/me/health/sleep?range=7');
    });
    expect(screen.getByLabelText('Show')).toHaveValue('7d');
  });

  it('lets Sleep & Recovery use its own range without touching other sections', async () => {
    renderDashboard();
    await waitFor(() => {
      expect(fetchedUrls()).toContain('/api/me/health/activity?range=7');
    });
    (global.fetch as jest.Mock).mockClear();

    fireEvent.change(screen.getByLabelText('Sleep & Recovery range'), {
      target: { value: '3d' },
    });

    await waitFor(() => {
      expect(fetchedUrls()).toContain('/api/me/health/sleep?range=3');
    });
    expect(fetchedUrls()).not.toContain('/api/me/health/activity?range=3');
    expect(screen.getByLabelText('Daily Activity range')).toHaveValue('7d');
    expect(screen.getByLabelText('Show')).toHaveValue('7d');
  });

  it('lets Daily Activity use its own range', async () => {
    renderDashboard();

    fireEvent.change(screen.getByLabelText('Daily Activity range'), {
      target: { value: '24h' },
    });

    await waitFor(() => {
      expect(fetchedUrls()).toContain('/api/me/health/activity?range=1');
    });
    expect(screen.getByLabelText('Sleep & Recovery range')).toHaveValue('7d');
  });

  it('resets section ranges when the page range changes', async () => {
    renderDashboard();

    fireEvent.change(screen.getByLabelText('Sleep & Recovery range'), {
      target: { value: '3d' },
    });
    fireEvent.change(screen.getByLabelText('Show'), {
      target: { value: '30d' },
    });

    expect(screen.getByLabelText('Sleep & Recovery range')).toHaveValue('30d');
    expect(screen.getByLabelText('Daily Activity range')).toHaveValue('30d');
  });
});
