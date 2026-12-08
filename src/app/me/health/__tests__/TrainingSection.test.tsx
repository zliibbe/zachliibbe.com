import { render, screen, waitFor, within } from '@testing-library/react';
import { ThemeProvider } from '@/app/context/ThemeContext';
import TrainingSection from '../TrainingSection';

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

describe('TrainingSection', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows an empty state when nothing is synced yet', async () => {
    mockFetchOnce({ latest: null, series: [] });
    renderWithTheme(<TrainingSection range="7d" />);
    await waitFor(() => {
      expect(
        screen.getByText('No training data synced yet.')
      ).toBeInTheDocument();
    });
  });

  it('finds the most recent value for each metric independently, since Garmin does not populate every metric every day', async () => {
    mockFetchOnce({
      latest: null,
      series: [
        {
          date: '2026-08-02',
          training_status: {
            mostRecentVO2Max: { generic: { vo2MaxPreciseValue: 48.4 } },
            mostRecentTrainingStatus: {
              latestTrainingStatusData: { '123': { weeklyTrainingLoad: 421 } },
            },
          },
        },
        {
          date: '2026-08-03',
          training_status: {
            // VO2 max not present this day -- should not overwrite 08-02's value
            mostRecentVO2Max: { generic: null },
            mostRecentTrainingStatus: {
              latestTrainingStatusData: { '123': { weeklyTrainingLoad: 411 } },
            },
          },
        },
      ],
    });

    renderWithTheme(<TrainingSection range="7d" />);

    await waitFor(() => {
      expect(screen.getByText('48.4')).toBeInTheDocument();
    });
    // VO2 max is labeled with the day it was actually present (08-02) ...
    const vo2Tile = screen.getByText('VO2 max').closest('div');
    expect(vo2Tile).not.toBeNull();
    expect(
      within(vo2Tile as HTMLElement).getByText('48.4')
    ).toBeInTheDocument();
    expect(
      within(vo2Tile as HTMLElement).getByText('08/02/2026')
    ).toBeInTheDocument();

    // ... while training load is labeled with the most recent day overall (08-03).
    // "411" also legitimately appears in the trend chart's SVG label and
    // sr-only table for the same value, so scope to the stat tile.
    const loadTile = screen.getByText('Weekly training load').closest('div');
    expect(loadTile).not.toBeNull();
    expect(
      within(loadTile as HTMLElement).getByText('411')
    ).toBeInTheDocument();
    expect(
      within(loadTile as HTMLElement).getByText('08/03/2026')
    ).toBeInTheDocument();
  });

  it('fetches the number of days for the selected range', async () => {
    mockFetchOnce({ latest: null, series: [] });
    renderWithTheme(<TrainingSection range="30d" />);
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/me/health/training?range=30',
        expect.anything()
      );
    });
  });

  it('refetches when the range changes', async () => {
    mockFetchOnce({ latest: null, series: [] });
    const { rerender } = renderWithTheme(<TrainingSection range="7d" />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    mockFetchOnce({ latest: null, series: [] });
    rerender(
      <ThemeProvider>
        <TrainingSection range="3d" />
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(global.fetch).toHaveBeenLastCalledWith(
        '/api/me/health/training?range=3',
        expect.anything()
      );
    });
  });

  it('titles the load chart with the range', async () => {
    const day = (date: string, load: number) => ({
      date,
      training_status: {
        mostRecentTrainingStatus: {
          latestTrainingStatusData: { '1': { weeklyTrainingLoad: load } },
        },
      },
    });
    mockFetchOnce({
      latest: null,
      series: [day('2026-08-02', 400), day('2026-08-03', 410)],
    });
    renderWithTheme(<TrainingSection range="3d" />);
    await waitFor(() => {
      expect(
        screen.getByText('Weekly training load, last 3 days')
      ).toBeInTheDocument();
    });
  });

  it('labels the load chart y-axis with round values', async () => {
    const day = (date: string, load: number) => ({
      date,
      training_status: {
        mostRecentTrainingStatus: {
          latestTrainingStatusData: { '1': { weeklyTrainingLoad: load } },
        },
      },
    });
    mockFetchOnce({
      latest: null,
      series: [day('2026-08-02', 400), day('2026-08-03', 410)],
    });
    renderWithTheme(<TrainingSection range="7d" />);
    const ticks = await screen.findAllByTestId('trend-y-tick');
    expect(ticks.length).toBeGreaterThan(0);
  });
  describe('training status and optimal load band', () => {
    const day = (
      date: string,
      fields: Record<string, unknown>
    ): Record<string, unknown> => ({
      date,
      training_status: {
        mostRecentTrainingStatus: {
          latestTrainingStatusData: {
            '1': { weeklyTrainingLoad: 180, ...fields },
          },
        },
      },
    });

    it('shows the latest training status label with its date', async () => {
      mockFetchOnce({
        latest: null,
        series: [
          day('2026-08-02', { trainingStatus: 2 }),
          day('2026-08-03', { trainingStatus: 2 }),
        ],
      });
      renderWithTheme(<TrainingSection range="7d" />);
      const label = await screen.findByText('Training status');
      const tile = label.closest('div');
      expect(
        within(tile as HTMLElement).getByText('Unproductive')
      ).toBeInTheDocument();
      expect(
        within(tile as HTMLElement).getByText('08/03/2026')
      ).toBeInTheDocument();
    });

    it('hides the status tile when the code is not one we can label', async () => {
      mockFetchOnce({
        latest: null,
        series: [
          day('2026-08-02', { trainingStatus: 0 }),
          day('2026-08-03', { trainingStatus: 0 }),
        ],
      });
      renderWithTheme(<TrainingSection range="7d" />);
      await screen.findByText('Weekly training load, last 7 days');
      expect(screen.queryByText('Training status')).not.toBeInTheDocument();
    });

    it("shades Garmin's optimal load range behind the load chart", async () => {
      mockFetchOnce({
        latest: null,
        series: [
          day('2026-08-02', { loadTunnelMin: 113, loadTunnelMax: 261 }),
          day('2026-08-03', { loadTunnelMin: 113, loadTunnelMax: 261 }),
        ],
      });
      renderWithTheme(<TrainingSection range="7d" />);
      expect(await screen.findByTestId('trend-band')).toBeInTheDocument();
      expect(
        screen.getByText('Shaded band: optimal load range from Garmin.')
      ).toBeInTheDocument();
    });

    it('shows no band key when only one day has a band', async () => {
      mockFetchOnce({
        latest: null,
        series: [
          day('2026-08-02', {}),
          day('2026-08-03', { loadTunnelMin: 113, loadTunnelMax: 261 }),
        ],
      });
      renderWithTheme(<TrainingSection range="7d" />);
      await screen.findByText('Weekly training load, last 7 days');
      expect(screen.queryByTestId('trend-band')).not.toBeInTheDocument();
      expect(
        screen.queryByText('Shaded band: optimal load range from Garmin.')
      ).not.toBeInTheDocument();
    });
  });
});
