import { fireEvent, render, screen } from '@testing-library/react';
import RangeSelect from '../RangeSelect';

describe('RangeSelect', () => {
  it('renders a labelled select with four options', () => {
    render(<RangeSelect value="7d" onChange={() => {}} />);

    const select = screen.getByLabelText('Show');
    expect(select).toBeInTheDocument();
    expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual([
      '24 hours',
      '3 days',
      '7 days',
      '30 days',
    ]);
  });

  it('shows the current value as selected', () => {
    render(<RangeSelect value="3d" onChange={() => {}} />);
    expect(screen.getByLabelText('Show')).toHaveValue('3d');
  });

  it('calls onChange with the chosen key', () => {
    const onChange = jest.fn();
    render(<RangeSelect value="7d" onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('Show'), {
      target: { value: '30d' },
    });

    expect(onChange).toHaveBeenCalledWith('30d');
  });

  it('uses a custom id and label when given', () => {
    render(
      <RangeSelect
        id="sleep-range"
        label="Sleep & Recovery range"
        hideLabel
        value="24h"
        onChange={() => {}}
      />
    );

    const select = screen.getByLabelText('Sleep & Recovery range');
    expect(select).toHaveAttribute('id', 'sleep-range');
    expect(select).toHaveValue('24h');
  });
});
