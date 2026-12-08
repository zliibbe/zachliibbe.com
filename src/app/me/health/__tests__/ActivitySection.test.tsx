import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { ThemeProvider } from '@/app/context/ThemeContext';
import { themes } from '@/app/styles/themes';
import ActivitySection from '../ActivitySection';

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

describe('ActivitySection', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows an empty state when there is no activity data yet', async () => {
    mockFetchOnce({ latest: null, series: [] });
    renderWithTheme(<ActivitySection range="7d" />);
    await waitFor(() => {
      expect(
        screen.getByText('No activity data synced yet.')
      ).toBeInTheDocument();
    });
  });

  it('renders steps/distance/calories/floors stat tiles from the real sync data shape', async () => {
    mockFetchOnce({
      latest: null,
      series: [
        {
          date: '2026-08-03',
          summary: {
            totalSteps: 6754,
            totalDistanceMeters: 5591,
            totalKilocalories: 2402,
          },
          floors: { floorValuesArray: [] },
        },
        {
          date: '2026-08-04',
          summary: {
            totalSteps: 7275,
            totalDistanceMeters: 6223,
            totalKilocalories: 2002,
          },
          floors: {
            floorValuesArray: [
              ['2026-08-04T06:00:00.0', '2026-08-04T06:15:00.0', 3, 0],
              ['2026-08-04T06:15:00.0', '2026-08-04T06:30:00.0', 3, 0],
            ],
          },
        },
      ],
    });

    renderWithTheme(<ActivitySection range="7d" />);

    await waitFor(() => {
      expect(screen.getByText('7,275')).toBeInTheDocument();
    });
    expect(screen.getByText('3.9 mi')).toBeInTheDocument();
    for (const label of ['Steps', 'Distance', 'Calories', 'Floors climbed']) {
      const tile = screen
        .getByText(label, { selector: 'span' })
        .closest('div') as HTMLElement;
      expect(within(tile).getByText('08/04/2026')).toBeInTheDocument();
    }
    expect(screen.queryByText(/that day/)).not.toBeInTheDocument();
    expect(screen.getByText('2,002')).toBeInTheDocument();
    // floors ascended summed from the floorValuesArray (3 + 3)
    expect(screen.getByText('6')).toBeInTheDocument();
  });

  it('fetches the number of days for the selected range', async () => {
    mockFetchOnce({ latest: null, series: [] });
    renderWithTheme(<ActivitySection range="30d" />);
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/me/health/activity?range=30',
        expect.anything()
      );
    });
  });

  it('refetches when the range changes', async () => {
    mockFetchOnce({ latest: null, series: [] });
    const { rerender } = renderWithTheme(<ActivitySection range="7d" />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    mockFetchOnce({ latest: null, series: [] });
    rerender(
      <ThemeProvider>
        <ActivitySection range="3d" />
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(global.fetch).toHaveBeenLastCalledWith(
        '/api/me/health/activity?range=3',
        expect.anything()
      );
    });
  });

  it('shows only the latest day at 24 hours without a steps chart', async () => {
    mockFetchOnce({
      latest: null,
      series: [
        { date: '2026-08-03', summary: { totalSteps: 6754 } },
        { date: '2026-08-04', summary: { totalSteps: 7275 } },
      ],
    });
    renderWithTheme(<ActivitySection range="24h" />);
    await waitFor(() => {
      expect(screen.getByText('7,275')).toBeInTheDocument();
    });
    expect(screen.queryByText(/Steps, last/)).not.toBeInTheDocument();
  });

  it('titles the steps chart with the range', async () => {
    mockFetchOnce({
      latest: null,
      series: [
        { date: '2026-08-03', summary: { totalSteps: 6754 } },
        { date: '2026-08-04', summary: { totalSteps: 7275 } },
      ],
    });
    renderWithTheme(<ActivitySection range="3d" />);
    await waitFor(() => {
      expect(screen.getByText('Steps, last 3 days')).toBeInTheDocument();
    });
  });

  it('draws the 10k step goal line relative to the tallest bar', async () => {
    mockFetchOnce({
      latest: null,
      series: [
        { date: '2026-08-03', summary: { totalSteps: 6754 } },
        { date: '2026-08-04', summary: { totalSteps: 20000 } },
      ],
    });
    renderWithTheme(<ActivitySection range="3d" />);
    const goal = await screen.findByTestId('steps-goal-line');
    expect(goal).toHaveStyle({ bottom: '50%' });
  });

  it('keeps the 10k goal line in view when every day is under 10k', async () => {
    mockFetchOnce({
      latest: null,
      series: [
        { date: '2026-08-03', summary: { totalSteps: 2500 } },
        { date: '2026-08-04', summary: { totalSteps: 5000 } },
      ],
    });
    renderWithTheme(<ActivitySection range="3d" />);
    const goal = await screen.findByTestId('steps-goal-line');
    expect(goal).toHaveStyle({ bottom: '100%' });
    expect(
      screen.getByRole('button', { name: /5,000 steps/ }).firstElementChild
    ).toHaveStyle({ height: '50%' });
  });

  it('fills days at or above the 10k goal with the theme accent color', async () => {
    mockFetchOnce({
      latest: null,
      series: [
        { date: '2026-08-03', summary: { totalSteps: 9999 } },
        { date: '2026-08-04', summary: { totalSteps: 10000 } },
        { date: '2026-08-05', summary: { totalSteps: 14321 } },
      ],
    });
    renderWithTheme(<ActivitySection range="3d" />);
    await screen.findByTestId('steps-goal-line');
    const fillOf = (name: RegExp) =>
      screen.getByRole('button', { name }).firstElementChild;
    const accent = themes.default.colors.accentPrimary;
    const base = themes.default.colors.gradientTwo;
    expect(fillOf(/9,999 steps/)).toHaveStyle({ backgroundColor: base });
    expect(fillOf(/10,000 steps/)).toHaveStyle({ backgroundColor: accent });
    expect(fillOf(/14,321 steps/)).toHaveStyle({ backgroundColor: accent });
  });

  it('labels every day on the x-axis as MM/DD for short ranges', async () => {
    mockFetchOnce({
      latest: null,
      series: [
        { date: '2026-08-02', summary: { totalSteps: 6754 } },
        { date: '2026-08-03', summary: { totalSteps: 8000 } },
        { date: '2026-08-04', summary: { totalSteps: 12000 } },
      ],
    });
    renderWithTheme(<ActivitySection range="3d" />);
    await screen.findByTestId('steps-goal-line');
    const ticks = screen.getAllByTestId('steps-x-tick');
    expect(ticks.map(t => t.textContent)).toEqual(['08/02', '08/03', '08/04']);
  });

  it('thins x-axis dates on long ranges but always labels the latest day', async () => {
    const series = Array.from({ length: 30 }, (_, i) => ({
      date: `2026-07-${String(i + 1).padStart(2, '0')}`,
      summary: { totalSteps: 5000 + i },
    }));
    mockFetchOnce({ latest: null, series });
    renderWithTheme(<ActivitySection range="30d" />);
    await screen.findByTestId('steps-goal-line');
    const labels = screen
      .getAllByTestId('steps-x-tick')
      .map(t => t.textContent);
    expect(labels.length).toBeLessThanOrEqual(6);
    expect(labels.at(-1)).toBe('07/30');
  });

  it('matches the tooltip swatch to the hovered bar color', async () => {
    mockFetchOnce({
      latest: null,
      series: [
        { date: '2026-08-03', summary: { totalSteps: 6000 } },
        { date: '2026-08-04', summary: { totalSteps: 12000 } },
      ],
    });
    renderWithTheme(<ActivitySection range="3d" />);
    await screen.findByTestId('steps-goal-line');
    fireEvent.mouseEnter(screen.getByRole('button', { name: /12,000 steps/ }));
    const tooltip = (await screen.findByText('08/04/2026', {
      selector: 'span[class*="tooltipLabel"]',
    })) as HTMLElement;
    const key = tooltip.parentElement?.firstElementChild;
    expect(key).toHaveStyle({
      backgroundColor: themes.default.colors.accentPrimary,
    });
  });

  it('labels the steps y-axis in thousands', async () => {
    mockFetchOnce({
      latest: null,
      series: [
        { date: '2026-08-03', summary: { totalSteps: 6754 } },
        { date: '2026-08-04', summary: { totalSteps: 12000 } },
      ],
    });
    renderWithTheme(<ActivitySection range="3d" />);
    await screen.findByTestId('steps-goal-line');
    const ticks = screen.getAllByTestId('steps-y-tick');
    expect(ticks.map(t => t.textContent)).toEqual(['0', '5k', '10k']);
    expect(ticks[2]).toHaveStyle({ bottom: `${(10000 / 12000) * 100}%` });
  });
});
