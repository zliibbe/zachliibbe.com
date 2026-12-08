import {
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import {
  dropLoneBands,
  formatDuration,
  SkeletonChart,
  SkeletonList,
  SkeletonStatRow,
  StalenessIndicator,
  StatTile,
  TrendLineChart,
  useHealthCategoryData,
} from '../shared';

describe('formatDuration', () => {
  it('formats whole hours and minutes', () => {
    expect(formatDuration(27120)).toBe('7h 32m');
  });

  it('truncates partial minutes', () => {
    expect(formatDuration(90)).toBe('0h 1m');
  });

  it('handles zero', () => {
    expect(formatDuration(0)).toBe('0h 0m');
  });

  it('never rounds minutes up to 60', () => {
    // Regression: Math.round((3599 % 3600) / 60) rounds up to 60,
    // producing the invalid "0h 60m" instead of carrying into the hour.
    expect(formatDuration(3599)).toBe('0h 59m');
  });
});

describe('StatTile', () => {
  it('renders the label and value', () => {
    render(<StatTile label="Steps" value="7,275" accentColor="#2a78d6" />);
    expect(screen.getByText('Steps')).toBeInTheDocument();
    expect(screen.getByText('7,275')).toBeInTheDocument();
  });

  it('shows the date apart from the label, without a comma', () => {
    render(
      <StatTile
        label="Steps"
        date="08/04/2026"
        value="7,275"
        accentColor="#2a78d6"
      />
    );
    expect(screen.getByText('Steps')).toBeInTheDocument();
    expect(screen.getByText('08/04/2026')).toBeInTheDocument();
    expect(screen.queryByText(/,\s*08\/04/)).not.toBeInTheDocument();
  });

  it('renders a sparkline when given at least 2 values', () => {
    render(
      <StatTile
        label="Steps"
        value="100"
        sparkline={[1, 2, 3]}
        accentColor="#2a78d6"
      />
    );
    expect(
      screen.getByRole('img', { name: /Trend sparkline/ })
    ).toBeInTheDocument();
  });

  it('renders no sparkline with fewer than 2 values', () => {
    render(
      <StatTile
        label="Steps"
        value="100"
        sparkline={[1]}
        accentColor="#2a78d6"
      />
    );
    expect(
      screen.queryByRole('img', { name: /Trend sparkline/ })
    ).not.toBeInTheDocument();
  });
});

describe('skeleton placeholders', () => {
  it('renders one placeholder tile per count and hides them from assistive tech', () => {
    const { container } = render(<SkeletonStatRow count={3} />);
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(3);
  });

  it('renders a chart placeholder at the requested height', () => {
    const { container } = render(<SkeletonChart height={44} />);
    const chart = container.querySelector('[aria-hidden="true"]');
    expect(chart).toHaveStyle({ height: '44px' });
  });

  it('renders one row per count for a list placeholder', () => {
    const { container } = render(<SkeletonList count={4} />);
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
    expect(container.firstElementChild?.children).toHaveLength(4);
  });
});

describe('StalenessIndicator', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-08-05T12:00:00Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders nothing when there is no data yet', () => {
    const { container } = render(<StalenessIndicator latestDate={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when the latest sync is within the threshold', () => {
    const { container } = render(
      <StalenessIndicator latestDate="2026-08-04" />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('shows a staleness warning once the latest sync is older than the threshold', () => {
    render(<StalenessIndicator latestDate="2026-08-01" />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Last synced 4 days ago'
    );
  });
});

describe('TrendLineChart', () => {
  const points = [
    { date: '2026-08-01', value: 7.0 },
    { date: '2026-08-02', value: 7.5 },
    { date: '2026-08-03', value: 8.0 },
  ];

  it('renders nothing with fewer than 2 points', () => {
    const { container } = render(
      <TrendLineChart
        points={[{ date: '2026-08-01', value: 7 }]}
        accentColor="#2a78d6"
        title="Sleep"
        tableCaption="Sleep by night"
      />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders the title and an accessible table with every point', () => {
    render(
      <TrendLineChart
        points={points}
        accentColor="#2a78d6"
        title="Sleep duration"
        tableCaption="Sleep duration by night"
      />
    );
    expect(screen.getByText('Sleep duration')).toBeInTheDocument();
    expect(screen.getByText('Sleep duration by night')).toBeInTheDocument();
    // header row + one row per point
    expect(screen.getAllByRole('row')).toHaveLength(points.length + 1);
  });

  it('shows the most recent value by default, before any interaction', () => {
    render(
      <TrendLineChart
        points={points}
        accentColor="#2a78d6"
        title="Sleep"
        formatValue={v => `${v}h`}
        tableCaption="caption"
      />
    );
    // "8h" appears twice by design: the visible SVG end-label and the
    // sr-only accessible table row for the same point.
    const svg = screen.getByRole('img', { name: /most recent 8h/ });
    expect(within(svg).getByText('8h')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows a tooltip for the focused point on keyboard focus, matching the hover contract', () => {
    render(
      <TrendLineChart
        points={points}
        accentColor="#2a78d6"
        title="Sleep"
        formatValue={v => `${v}h`}
        tableCaption="caption"
      />
    );

    const firstHitZone = screen.getByRole('button', { name: /08\/01\/2026/ });
    fireEvent.focus(firstHitZone);

    const tooltip = screen.getByRole('status');
    expect(within(tooltip).getByText('7h')).toBeInTheDocument();
    expect(within(tooltip).getByText('08/01/2026')).toBeInTheDocument();
  });

  it('hides the tooltip on blur', () => {
    render(
      <TrendLineChart
        points={points}
        accentColor="#2a78d6"
        title="Sleep"
        formatValue={v => `${v}h`}
        tableCaption="caption"
      />
    );

    const firstHitZone = screen.getByRole('button', { name: /08\/01\/2026/ });
    fireEvent.focus(firstHitZone);
    fireEvent.blur(firstHitZone);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('draws no goal line unless a goal is given', () => {
    render(
      <TrendLineChart
        points={points}
        accentColor="#2a78d6"
        title="Sleep"
        tableCaption="caption"
      />
    );
    expect(screen.queryByTestId('trend-goal-line')).not.toBeInTheDocument();
  });

  it('scales to include a goal above every point, so its line stays in view', () => {
    render(
      <TrendLineChart
        points={points}
        accentColor="#2a78d6"
        title="Sleep"
        tableCaption="caption"
        goal={9}
      />
    );
    // 9h is the top of the scale: the top padding edge of the 140px chart.
    const goal = screen.getByTestId('trend-goal-line');
    expect(goal).toHaveAttribute('y1', '24');
    expect(goal).toHaveAttribute('y2', '24');
  });

  it('places a goal below the tallest point proportionally', () => {
    render(
      <TrendLineChart
        points={[
          { date: '2026-08-01', value: 6 },
          { date: '2026-08-02', value: 12 },
        ]}
        accentColor="#2a78d6"
        title="Sleep"
        tableCaption="caption"
        goal={6}
      />
    );
    // Halfway up the 92px plot area: 140 - 24 - 46.
    expect(screen.getByTestId('trend-goal-line')).toHaveAttribute('y1', '70');
  });

  it('fits the scale to the data instead of zero when asked, so small swings stay visible', () => {
    render(
      <TrendLineChart
        points={[
          { date: '2026-08-01', value: 50 },
          { date: '2026-08-02', value: 60 },
        ]}
        accentColor="#2a78d6"
        title="Resting HR"
        tableCaption="caption"
        zeroBaseline={false}
        card
      />
    );
    // 50 sits on the bottom padding edge (y=116), 60 on the top (y=24).
    expect(
      screen.getByRole('button', { name: /08\/01\/2026/ })
    ).toBeInTheDocument();
    expect(screen.getByTestId('trend-line')).toHaveAttribute(
      'd',
      'M24.0,116.0 L616.0,24.0'
    );
  });

  it('draws no band unless points carry one', () => {
    render(
      <TrendLineChart
        points={points}
        accentColor="#2a78d6"
        title="Load"
        tableCaption="caption"
      />
    );
    expect(screen.queryByTestId('trend-band')).not.toBeInTheDocument();
  });

  it('shades the band between each point low and high, scaled to keep the top in view', () => {
    render(
      <TrendLineChart
        points={[
          { date: '2026-08-01', value: 0, band: { low: 3, high: 6 } },
          { date: '2026-08-02', value: 3, band: { low: 3, high: 6 } },
        ]}
        accentColor="#2a78d6"
        title="Load"
        tableCaption="caption"
      />
    );
    // 6 is the top of the scale (y=24); 3 sits halfway (y=70). Upper edge
    // runs left to right, lower edge back right to left.
    expect(screen.getByTestId('trend-band')).toHaveAttribute(
      'points',
      '24.0,24.0 616.0,24.0 616.0,70.0 24.0,70.0'
    );
  });

  it('labels the y-axis with round values when asked', () => {
    render(
      <TrendLineChart
        points={[
          { date: '2026-08-01', value: 58 },
          { date: '2026-08-02', value: 62 },
        ]}
        accentColor="#2a78d6"
        title="Resting HR"
        tableCaption="caption"
        zeroBaseline={false}
        yAxis
        formatTick={v => String(v)}
      />
    );
    const labels = screen
      .getAllByTestId('trend-y-tick')
      .map(t => t.textContent);
    expect(labels).toEqual(['58', '60', '62']);
  });

  it('draws no y-axis by default', () => {
    render(
      <TrendLineChart
        points={points}
        accentColor="#2a78d6"
        title="Load"
        tableCaption="caption"
      />
    );
    expect(screen.queryByTestId('trend-y-tick')).not.toBeInTheDocument();
  });

  it('breaks the band at days without one instead of bridging the gap', () => {
    const band = { low: 3, high: 6 };
    render(
      <TrendLineChart
        points={[
          { date: '2026-08-01', value: 0, band },
          { date: '2026-08-02', value: 3, band },
          { date: '2026-08-03', value: 3 },
          { date: '2026-08-04', value: 3, band },
          { date: '2026-08-05', value: 3, band },
          { date: '2026-08-06', value: 3 },
          { date: '2026-08-07', value: 3, band },
        ]}
        accentColor="#2a78d6"
        title="Load"
        tableCaption="caption"
      />
    );
    // Two runs of 2+ banded days; the lone banded last day draws nothing.
    expect(screen.getAllByTestId('trend-band')).toHaveLength(2);
  });

  it('ignores a lone banded day when scaling the chart', () => {
    render(
      <TrendLineChart
        points={[
          { date: '2026-08-01', value: 0 },
          { date: '2026-08-02', value: 6, band: { low: 3, high: 60 } },
        ]}
        accentColor="#2a78d6"
        title="Load"
        tableCaption="caption"
        yAxis
        formatTick={v => String(v)}
      />
    );
    const labels = screen
      .getAllByTestId('trend-y-tick')
      .map(t => t.textContent);
    // Scale spans the values (0 to 6), not the lone band's high of 60.
    expect(labels.map(Number).every(v => v <= 6)).toBe(true);
    expect(screen.queryByTestId('trend-band')).not.toBeInTheDocument();
  });
});

describe('useHealthCategoryData', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  const extractRow = (raw: { date: string }) => raw;

  it('stops refreshing when a refetch after a range change fails', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ series: [{ date: '2026-12-07' }] }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({}),
      });

    const { result, rerender } = renderHook(
      ({ url }) =>
        useHealthCategoryData({
          url,
          jsonKey: 'series',
          label: 'x',
          extractRow,
        }),
      { initialProps: { url: '/a?range=7' } }
    );
    await waitFor(() => expect(result.current.rows).toHaveLength(1));

    rerender({ url: '/a?range=30' });
    await waitFor(() => expect(result.current.error).not.toBeNull());
    expect(result.current.refreshing).toBe(false);
  });
});

describe('dropLoneBands', () => {
  const band = { low: 3, high: 6 };

  it('keeps bands on back-to-back banded days', () => {
    const points = [
      { date: '2026-08-01', value: 1, band },
      { date: '2026-08-02', value: 2, band },
    ];
    expect(dropLoneBands(points)).toEqual(points);
  });

  it('drops a band with no banded neighbor', () => {
    expect(
      dropLoneBands([
        { date: '2026-08-01', value: 1, band },
        { date: '2026-08-02', value: 2 },
        { date: '2026-08-03', value: 3, band },
      ])
    ).toEqual([
      { date: '2026-08-01', value: 1 },
      { date: '2026-08-02', value: 2 },
      { date: '2026-08-03', value: 3 },
    ]);
  });
});
