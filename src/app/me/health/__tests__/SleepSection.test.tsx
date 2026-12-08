import { render, screen, waitFor, within } from '@testing-library/react';
import { ThemeProvider } from '@/app/context/ThemeContext';
import SleepSection from '../SleepSection';

function renderWithTheme(ui: React.ReactElement) {
  return render(<ThemeProvider>{ui}</ThemeProvider>);
}

function mockFetchOnce(body: unknown, ok = true) {
  (global.fetch as jest.Mock).mockResolvedValueOnce({
    ok,
    status: ok ? 200 : 500,
    json: async () => body,
  });
}

function sleepDay(date: string, seconds: number) {
  return {
    date,
    sleep: {
      dailySleepDTO: {
        sleepTimeSeconds: seconds,
        deepSleepSeconds: 3600,
        lightSleepSeconds: 14400,
        remSleepSeconds: 3600,
        awakeSleepSeconds: 60,
      },
    },
  };
}

describe('SleepSection', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows a loading state before data arrives', () => {
    (global.fetch as jest.Mock).mockReturnValue(new Promise(() => {}));
    renderWithTheme(<SleepSection range="7d" />);
    expect(screen.getByText('Loading sleep data...')).toBeInTheDocument();
  });

  it('shows an empty state when there is no sleep data yet', async () => {
    mockFetchOnce({ latest: null, series: [] });
    renderWithTheme(<SleepSection range="7d" />);
    await waitFor(() => {
      expect(screen.getByText('No sleep data synced yet.')).toBeInTheDocument();
    });
  });

  it('shows an error state when the fetch fails', async () => {
    mockFetchOnce(null, false);
    renderWithTheme(<SleepSection range="7d" />);
    await waitFor(() => {
      expect(screen.getByText(/Error:/)).toBeInTheDocument();
    });
  });

  it('renders the latest sleep duration and stage breakdown from the real sync data shape', async () => {
    mockFetchOnce({
      latest: null,
      series: [
        {
          date: '2026-08-04',
          sleep: {
            dailySleepDTO: {
              sleepTimeSeconds: 27120,
              deepSleepSeconds: 5340,
              lightSleepSeconds: 17400,
              remSleepSeconds: 4380,
              awakeSleepSeconds: 60,
            },
          },
          stress: { avgStressLevel: 22 },
        },
      ],
    });

    renderWithTheme(<SleepSection range="7d" />);

    await waitFor(() => {
      expect(screen.getByText('7h 32m')).toBeInTheDocument();
    });
    expect(screen.getByText('22')).toBeInTheDocument();
    expect(screen.getByText('Deep')).toBeInTheDocument();
    expect(screen.getByText('Light')).toBeInTheDocument();
    expect(screen.getByText('REM')).toBeInTheDocument();
  });

  it('fetches the number of days for the selected range', async () => {
    mockFetchOnce({ latest: null, series: [] });
    renderWithTheme(<SleepSection range="3d" />);
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/me/health/sleep?range=3',
        expect.anything()
      );
    });
  });

  it('refetches when the range changes', async () => {
    mockFetchOnce({ latest: null, series: [] });
    const { rerender } = renderWithTheme(<SleepSection range="7d" />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    mockFetchOnce({ latest: null, series: [] });
    rerender(
      <ThemeProvider>
        <SleepSection range="30d" />
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(global.fetch).toHaveBeenLastCalledWith(
        '/api/me/health/sleep?range=30',
        expect.anything()
      );
    });
  });

  it('titles the trend chart with the range and trims older nights', async () => {
    mockFetchOnce({
      latest: null,
      series: [
        sleepDay('2026-08-02', 25200),
        sleepDay('2026-08-03', 27000),
        sleepDay('2026-08-04', 28800),
      ],
    });
    renderWithTheme(<SleepSection range="3d" />);
    await waitFor(() => {
      expect(
        screen.getByText('Sleep duration, last 3 days')
      ).toBeInTheDocument();
    });
  });

  it('shows only the latest night at 24 hours without a chart', async () => {
    mockFetchOnce({
      latest: null,
      series: [sleepDay('2026-08-03', 27000), sleepDay('2026-08-04', 28800)],
    });
    renderWithTheme(<SleepSection range="24h" />);
    await waitFor(() => {
      expect(screen.getByText('08/04/2026')).toBeInTheDocument();
    });
    expect(screen.queryByText(/Sleep duration, last/)).not.toBeInTheDocument();
  });
  describe('resting heart rate', () => {
    const rhrDay = (date: string, bpm: number) => ({
      ...sleepDay(date, 27000),
      resting_hr: {
        allMetrics: {
          metricsMap: {
            WELLNESS_RESTING_HEART_RATE: [{ value: bpm, calendarDate: date }],
          },
        },
      },
    });

    it('shows the latest resting heart rate from the daily wellness shape', async () => {
      mockFetchOnce({
        latest: null,
        series: [rhrDay('2026-08-03', 54), rhrDay('2026-08-04', 52)],
      });
      renderWithTheme(<SleepSection range="7d" />);
      const label = await screen.findByText('Resting HR');
      const tile = label.closest('div') as HTMLElement;
      expect(within(tile).getByText('52 bpm')).toBeInTheDocument();
      expect(within(tile).getByText('08/04/2026')).toBeInTheDocument();
    });

    it('falls back to the sleep record when the wellness metric is missing', async () => {
      mockFetchOnce({
        latest: null,
        series: [
          {
            ...sleepDay('2026-08-04', 27000),
            sleep: {
              ...sleepDay('2026-08-04', 27000).sleep,
              restingHeartRate: 49,
            },
          },
        ],
      });
      renderWithTheme(<SleepSection range="7d" />);
      expect(await screen.findByText('49 bpm')).toBeInTheDocument();
    });

    it('charts resting heart rate over the selected range', async () => {
      mockFetchOnce({
        latest: null,
        series: [
          rhrDay('2026-08-02', 55),
          rhrDay('2026-08-03', 54),
          rhrDay('2026-08-04', 52),
        ],
      });
      renderWithTheme(<SleepSection range="3d" />);
      expect(
        await screen.findByText('Resting heart rate, last 3 days')
      ).toBeInTheDocument();
    });

    it('shows no resting heart rate tile or chart without data', async () => {
      mockFetchOnce({
        latest: null,
        series: [sleepDay('2026-08-03', 27000), sleepDay('2026-08-04', 28800)],
      });
      renderWithTheme(<SleepSection range="7d" />);
      await screen.findAllByText('08/04/2026');
      expect(screen.queryByText(/Resting HR/)).not.toBeInTheDocument();
      expect(
        screen.queryByText(/Resting heart rate, last/)
      ).not.toBeInTheDocument();
    });
  });
});
