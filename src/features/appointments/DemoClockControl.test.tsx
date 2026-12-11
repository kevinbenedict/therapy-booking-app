import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getNow, getOffsetMs } from '@/lib/clock';
import { id } from '../../i18n/id';
import { fetchNextSlotStart } from './api';
import { DemoClockControl } from './DemoClockControl';

vi.mock('./api', () => ({ fetchNextSlotStart: vi.fn() }));

const t = id.demoClock;

beforeEach(() => {
  window.sessionStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-14T03:00:00Z'));
  vi.mocked(fetchNextSlotStart).mockReset();
});
afterEach(() => vi.useRealTimers());

async function open() {
  const user = userEvent.setup();
  render(<DemoClockControl />);
  await user.click(screen.getByRole('button', { name: t.open }));
  return user;
}

describe('DemoClockControl', () => {
  it('adds an hour and a day, and resets', async () => {
    const user = await open();
    await user.click(screen.getByRole('button', { name: t.plusHour }));
    await user.click(screen.getByRole('button', { name: t.plusDay }));
    expect(getNow().toISOString()).toBe('2026-12-15T04:00:00.000Z');
    await user.click(screen.getByRole('button', { name: t.reset }));
    expect(getOffsetMs()).toBe(0);
  });

  it('jumps to the start of the next appointment', async () => {
    vi.mocked(fetchNextSlotStart).mockResolvedValue(new Date('2026-12-16T03:00:00Z'));
    const user = await open();
    await user.click(screen.getByRole('button', { name: t.jumpNext }));
    expect(getNow().toISOString()).toBe('2026-12-16T03:00:00.000Z');
  });

  it('says so when there is no next appointment', async () => {
    vi.mocked(fetchNextSlotStart).mockResolvedValue(null);
    const user = await open();
    await user.click(screen.getByRole('button', { name: t.jumpNext }));
    expect(await screen.findByRole('status')).toHaveTextContent(t.noNext);
    expect(getOffsetMs()).toBe(0);
  });
});
