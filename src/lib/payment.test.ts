import { afterEach, describe, expect, it, vi } from 'vitest';
import { MockPaymentProvider } from './payment';

const context = { therapistId: 't1', slotStart: new Date('2026-12-14T03:00:00.000Z') };

afterEach(() => {
  vi.useRealTimers();
});

describe('MockPaymentProvider', () => {
  it('resolves mock_paid', async () => {
    await expect(new MockPaymentProvider(0).pay(250000, context)).resolves.toEqual({
      status: 'mock_paid',
    });
  });

  it('waits about one second by default', async () => {
    vi.useFakeTimers();
    let done = false;
    const payment = new MockPaymentProvider().pay(250000, context).then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(999);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await payment;
    expect(done).toBe(true);
  });
});
