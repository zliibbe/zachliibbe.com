import { render, screen } from '@testing-library/react';
import AthleteDashboard from '../AthleteDashboard';

jest.mock('@/app/components/Footer', () => ({
  __esModule: true,
  default: () => null,
}));

const race = {
  name: 'Colorado Springs Marathon',
  date: '2027-10-02',
};

describe('AthleteDashboard', () => {
  it('shows the countdown to the goal race', () => {
    render(
      <AthleteDashboard
        summary={{ race, phase: null }}
        today="2026-12-07"
        showPrivate={false}
      />
    );

    expect(screen.getByText('299')).toBeInTheDocument();
    expect(screen.getByText('Colorado Springs Marathon')).toBeInTheDocument();
    expect(screen.getByText(/43 weeks to go/)).toBeInTheDocument();
  });

  it('shows the current phase when there is one', () => {
    render(
      <AthleteDashboard
        summary={{ race, phase: 'Base building' }}
        today="2026-12-07"
        showPrivate={false}
      />
    );

    expect(screen.getByText(/Base building/)).toBeInTheDocument();
  });

  it('shows an empty state when no goal race is set', () => {
    render(
      <AthleteDashboard
        summary={{ race: null, phase: null }}
        today="2026-12-07"
        showPrivate={false}
      />
    );

    expect(screen.getByText(/No goal race set yet/)).toBeInTheDocument();
  });

  it('hides the private section from visitors', () => {
    render(
      <AthleteDashboard
        summary={{ race, phase: null }}
        today="2026-12-07"
        showPrivate={false}
      />
    );

    expect(
      screen.queryByRole('region', { name: 'Coach' })
    ).not.toBeInTheDocument();
  });

  it('shows the private section to the owner', () => {
    render(
      <AthleteDashboard
        summary={{ race, phase: null }}
        today="2026-12-07"
        showPrivate
      />
    );

    expect(screen.getByRole('region', { name: 'Coach' })).toBeInTheDocument();
  });
});
