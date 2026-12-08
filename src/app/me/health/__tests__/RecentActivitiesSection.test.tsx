import { render, screen, waitFor, within } from '@testing-library/react';
import { ThemeProvider } from '@/app/context/ThemeContext';
import { formatDisplayDate } from '@/lib/garmin-health/date';
import RecentActivitiesSection from '../RecentActivitiesSection';

function renderWithTheme(ui: React.ReactElement) {
  return render(<ThemeProvider>{ui}</ThemeProvider>);
}

function mockFetchOnce(body: unknown) {
  (global.fetch as jest.Mock).mockResolvedValueOnce({
    ok: true,
    status: 200,
    json: async () => body,
  });
}

function localStamp(daysAgo: number) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(8, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  // Garmin's startTimeGMT: UTC, no offset marker. One hour inside the
  // N-day mark so a 1-day-old activity still counts for the 24h range.
  const gmt = new Date(Date.now() - (daysAgo * 24 - 1) * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ');
  return { stamp: `${day} 08:00:00`, day, gmt };
}

describe('RecentActivitiesSection', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows an empty state when there are no activities yet', async () => {
    mockFetchOnce({ activities: [] });
    renderWithTheme(<RecentActivitiesSection range="30d" />);
    await waitFor(() => {
      expect(screen.getByText('No activities synced yet.')).toBeInTheDocument();
    });
  });

  it('renders a formatted activity from the real Garmin response shape', async () => {
    const { stamp, day, gmt } = localStamp(2);
    mockFetchOnce({
      activities: [
        {
          activityId: 123,
          activityName: 'Teller County Mountain Biking',
          activityType: { typeKey: 'mountain_biking' },
          startTimeLocal: stamp,
          startTimeGMT: gmt,
          distance: 7892.17,
          duration: 7440.23,
          calories: 817,
          averageHR: 114,
        },
      ],
    });

    renderWithTheme(<RecentActivitiesSection range="30d" />);

    await waitFor(() => {
      expect(
        screen.getByText('Teller County Mountain Biking')
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText(`Mountain Biking · ${formatDisplayDate(day)}`)
    ).toBeInTheDocument();
    expect(screen.getByText('4.9 mi')).toBeInTheDocument();
    expect(screen.getByText('2h 4m')).toBeInTheDocument();
    expect(screen.getByText('817 cal')).toBeInTheDocument();
    expect(screen.getByText('114 bpm avg')).toBeInTheDocument();
  });

  it('falls back to a title-cased type label when activityName is missing', async () => {
    mockFetchOnce({
      activities: [
        {
          activityId: 456,
          activityType: { typeKey: 'trail_running' },
          startTimeLocal: localStamp(3).stamp,
          startTimeGMT: localStamp(3).gmt,
          distance: null,
          duration: null,
          calories: null,
          averageHR: null,
        },
      ],
    });

    renderWithTheme(<RecentActivitiesSection range="30d" />);

    await waitFor(() => {
      expect(screen.getByText('Trail Running')).toBeInTheDocument();
    });
  });
  it('only lists activities inside the selected range', async () => {
    mockFetchOnce({
      activities: [
        {
          activityId: 1,
          activityName: 'Recent Ride',
          activityType: { typeKey: 'cycling' },
          startTimeLocal: localStamp(1).stamp,
          startTimeGMT: localStamp(1).gmt,
        },
        {
          activityId: 2,
          activityName: 'Old Run',
          activityType: { typeKey: 'running' },
          startTimeLocal: localStamp(10).stamp,
          startTimeGMT: localStamp(10).gmt,
        },
      ],
    });

    renderWithTheme(<RecentActivitiesSection range="7d" />);

    await waitFor(() => {
      expect(screen.getByText('Recent Ride')).toBeInTheDocument();
    });
    expect(screen.queryByText('Old Run')).not.toBeInTheDocument();
  });

  it('shows a range-specific empty state when nothing falls inside the range', async () => {
    mockFetchOnce({
      activities: [
        {
          activityId: 2,
          activityName: 'Old Run',
          activityType: { typeKey: 'running' },
          startTimeLocal: localStamp(10).stamp,
          startTimeGMT: localStamp(10).gmt,
        },
      ],
    });

    renderWithTheme(<RecentActivitiesSection range="3d" />);

    await waitFor(() => {
      expect(
        screen.getByText('No activities in the last 3 days.')
      ).toBeInTheDocument();
    });
  });

  it('re-filters without refetching when the range changes', async () => {
    mockFetchOnce({
      activities: [
        {
          activityId: 2,
          activityName: 'Ten Day Old Run',
          activityType: { typeKey: 'running' },
          startTimeLocal: localStamp(10).stamp,
          startTimeGMT: localStamp(10).gmt,
        },
      ],
    });

    const { rerender } = renderWithTheme(
      <RecentActivitiesSection range="7d" />
    );
    await waitFor(() => {
      expect(
        screen.getByText('No activities in the last 7 days.')
      ).toBeInTheDocument();
    });

    rerender(
      <ThemeProvider>
        <RecentActivitiesSection range="30d" />
      </ThemeProvider>
    );

    expect(screen.getByText('Ten Day Old Run')).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
  it('lists strength sessions in their own column, apart from cardio', async () => {
    mockFetchOnce({
      activities: [
        {
          activityId: 10,
          activityName: 'Morning Run',
          activityType: { typeKey: 'running' },
          startTimeLocal: localStamp(1).stamp,
          startTimeGMT: localStamp(1).gmt,
        },
        {
          activityId: 11,
          activityName: 'Leg Day',
          activityType: { typeKey: 'strength_training' },
          startTimeLocal: localStamp(2).stamp,
          startTimeGMT: localStamp(2).gmt,
        },
      ],
    });

    renderWithTheme(<RecentActivitiesSection range="30d" />);

    const cardio = await screen.findByRole('region', { name: 'Cardio' });
    const strength = screen.getByRole('region', { name: 'Strength' });
    expect(within(cardio).getByText('Morning Run')).toBeInTheDocument();
    expect(within(cardio).queryByText('Leg Day')).not.toBeInTheDocument();
    expect(within(strength).getByText('Leg Day')).toBeInTheDocument();
    expect(within(strength).queryByText('Morning Run')).not.toBeInTheDocument();
  });

  it('shows an empty note in a column with nothing in range', async () => {
    mockFetchOnce({
      activities: [
        {
          activityId: 10,
          activityName: 'Morning Run',
          activityType: { typeKey: 'running' },
          startTimeLocal: localStamp(1).stamp,
          startTimeGMT: localStamp(1).gmt,
        },
      ],
    });

    renderWithTheme(<RecentActivitiesSection range="30d" />);

    const strength = await screen.findByRole('region', { name: 'Strength' });
    expect(
      within(strength).getByText('No strength sessions in the last 30 days.')
    ).toBeInTheDocument();
  });

  it('hides distance on strength sessions', async () => {
    mockFetchOnce({
      activities: [
        {
          activityId: 11,
          activityName: 'Leg Day',
          activityType: { typeKey: 'strength_training' },
          startTimeLocal: localStamp(2).stamp,
          startTimeGMT: localStamp(2).gmt,
          distance: 0,
          duration: 2700,
          calories: 300,
        },
      ],
    });

    renderWithTheme(<RecentActivitiesSection range="30d" />);

    await screen.findByText('Leg Day');
    expect(screen.queryByText(/ mi$/)).not.toBeInTheDocument();
    expect(screen.getByText('45m')).toBeInTheDocument();
    expect(screen.getByText('300 cal')).toBeInTheDocument();
  });
});
