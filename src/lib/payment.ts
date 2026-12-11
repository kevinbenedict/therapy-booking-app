// Payment provider abstraction (spec 6.6). A real provider replaces the mock in the MVP
// without changing the booking flow. The client never sends a payment status to the server.
export type PaymentContext = { therapistId: string; slotStart: Date };
export type PaymentResult = { status: 'mock_paid' };

export interface PaymentProvider {
  pay(amountIdr: number, context: PaymentContext): Promise<PaymentResult>;
}

/** Waits a moment so the screen feels real, then always succeeds. */
export class MockPaymentProvider implements PaymentProvider {
  private readonly delayMs: number;

  constructor(delayMs = 1000) {
    this.delayMs = delayMs;
  }

  async pay(_amountIdr: number, _context: PaymentContext): Promise<PaymentResult> {
    await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    return { status: 'mock_paid' };
  }
}

export const paymentProvider: PaymentProvider = new MockPaymentProvider();
