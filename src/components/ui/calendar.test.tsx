import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { id } from '../../i18n/id';
import { Calendar } from './calendar';

describe('Calendar', () => {
  it('shows the month in Indonesian and starts the week on Monday', () => {
    render(<Calendar mode="single" defaultMonth={new Date(2026, 11, 1)} />);
    expect(screen.getByText('Desember 2026')).toBeInTheDocument();
    const headers = screen.getAllByRole('columnheader', { hidden: true }).map((el) => el.textContent);
    expect(headers).toEqual([1, 2, 3, 4, 5, 6, 7].map((d) => id.weekdays[d as 1].short));
    expect(headers[0]).toBe('Sen');
    expect(headers[6]).toBe('Min');
  });

  it('labels the navigation buttons in Indonesian', () => {
    render(<Calendar mode="single" defaultMonth={new Date(2026, 11, 1)} />);
    expect(screen.getByRole('button', { name: id.calendar.previousMonth })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: id.calendar.nextMonth })).toBeInTheDocument();
  });
});
