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

function rangeTrigger(label: string) {
  return screen.getByRole('combobox', { name: new RegExp(label) });
}

function pickRange(label: string, option: string) {
  fireEvent.click(rangeTrigger(label));
  fireEvent.click(screen.getByRole('option', { name: option }));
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
    expect(rangeTrigger('Range for all sections')).toHaveTextContent('7 days');
    await waitFor(() => {
      expect(fetchedUrls()).toContain('/api/me/health/sleep?range=7');
    });
  });

  it('refetches every series section and saves the choice when changed', async () => {
    renderDashboard();

    pickRange('Range for all sections', '30 days');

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
      expect(rangeTrigger('Range for all sections')).toHaveTextContent(
        '3 days'
      );
    });
  });

  it('ignores an invalid saved range', async () => {
    window.localStorage.setItem('health-range', 'bogus');
    renderDashboard();

    await waitFor(() => {
      expect(fetchedUrls()).toContain('/api/me/health/sleep?range=7');
    });
    expect(rangeTrigger('Range for all sections')).toHaveTextContent('7 days');
  });

  it('lets Sleep & Recovery use its own range without touching other sections', async () => {
    renderDashboard();
    await waitFor(() => {
      expect(fetchedUrls()).toContain('/api/me/health/activity?range=7');
    });
    (global.fetch as jest.Mock).mockClear();

    pickRange('Sleep & Recovery range', '3 days');

    await waitFor(() => {
      expect(fetchedUrls()).toContain('/api/me/health/sleep?range=3');
    });
    expect(fetchedUrls()).not.toContain('/api/me/health/activity?range=3');
    expect(rangeTrigger('Daily Activity range')).toHaveTextContent('7 days');
    expect(rangeTrigger('Range for all sections')).toHaveTextContent('7 days');
  });

  it('lets Daily Activity use its own range', async () => {
    renderDashboard();

    pickRange('Daily Activity range', '24 hours');

    await waitFor(() => {
      expect(fetchedUrls()).toContain('/api/me/health/activity?range=1');
    });
    expect(rangeTrigger('Sleep & Recovery range')).toHaveTextContent('7 days');
  });

  it('resets section ranges when the page range changes', async () => {
    renderDashboard();

    pickRange('Sleep & Recovery range', '3 days');
    pickRange('Range for all sections', '30 days');

    expect(rangeTrigger('Sleep & Recovery range')).toHaveTextContent('30 days');
    expect(rangeTrigger('Daily Activity range')).toHaveTextContent('30 days');
  });

  it('lets Advanced Training use its own range', async () => {
    renderDashboard();

    pickRange('Advanced Training range', '3 days');

    await waitFor(() => {
      expect(fetchedUrls()).toContain('/api/me/health/training?range=3');
    });
    expect(rangeTrigger('Daily Activity range')).toHaveTextContent('7 days');
  });
});
