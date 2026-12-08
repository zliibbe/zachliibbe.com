import { fireEvent, render, screen } from '@testing-library/react';
import RangeSelect from '../RangeSelect';

function trigger(label = 'Range for all sections') {
  return screen.getByRole('combobox', { name: new RegExp(label) });
}

describe('RangeSelect', () => {
  it('shows the current range on a labelled, collapsed trigger', () => {
    render(<RangeSelect value="3d" onChange={() => {}} />);

    expect(trigger()).toHaveTextContent('3 days');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('opens a styled list of four ranges with the current one selected', () => {
    render(<RangeSelect value="7d" onChange={() => {}} />);
    fireEvent.click(trigger());

    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    const options = screen.getAllByRole('option');
    expect(options.map(o => o.textContent)).toEqual([
      '24 hours',
      '3 days',
      '7 days',
      '30 days',
    ]);
    expect(screen.getByRole('option', { name: '7 days' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });

  it('calls onChange and closes when an option is clicked', () => {
    const onChange = jest.fn();
    render(<RangeSelect value="7d" onChange={onChange} />);

    fireEvent.click(trigger());
    fireEvent.click(screen.getByRole('option', { name: '30 days' }));

    expect(onChange).toHaveBeenCalledWith('30d');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('supports the keyboard: arrows move, Enter picks, Escape closes', () => {
    const onChange = jest.fn();
    render(<RangeSelect value="7d" onChange={onChange} />);
    const button = trigger();

    fireEvent.keyDown(button, { key: 'ArrowDown' });
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(button).toHaveAttribute(
      'aria-activedescendant',
      'health-range-option-7d'
    );

    fireEvent.keyDown(button, { key: 'ArrowDown' });
    fireEvent.keyDown(button, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('30d');

    fireEvent.keyDown(button, { key: 'ArrowUp' });
    fireEvent.keyDown(button, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('closes when focus leaves the trigger', () => {
    render(<RangeSelect value="7d" onChange={() => {}} />);
    fireEvent.click(trigger());
    fireEvent.blur(trigger());
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  // Safari never focuses a clicked button, so blur alone can't close it.
  it('closes on a press outside, without relying on focus', () => {
    render(
      <div>
        <RangeSelect value="7d" onChange={() => {}} />
        <p>Elsewhere</p>
      </div>
    );
    fireEvent.click(trigger());
    fireEvent.pointerDown(screen.getByRole('option', { name: '3 days' }));
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    fireEvent.pointerDown(screen.getByText('Elsewhere'));
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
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

    const button = trigger('Sleep & Recovery range');
    expect(button).toHaveAttribute('id', 'sleep-range');
    expect(button).toHaveTextContent('24 hours');
  });
});
