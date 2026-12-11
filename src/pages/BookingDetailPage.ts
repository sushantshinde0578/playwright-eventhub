import type { Locator } from '@playwright/test';
import { ROUTES } from '@/config/constants';
import { step } from '@/utils/step';
import { BasePage } from './BasePage';

export class BookingDetailPage extends BasePage {
  protected path: string = ROUTES.bookings;
  readonly readyMarker: Locator = this.heading('Event Details').or(
    this.heading('Booking not found'),
  );

  readonly notFoundState = this.heading('Booking not found');
  readonly eventTitle = this.page.getByRole('heading', { level: 1 });
  readonly cancelButton = this.main.getByRole('button', { name: 'Cancel Booking' });
  readonly checkRefundButton = this.page.getByTestId('check-refund-btn');
  readonly refundSpinner = this.page.getByTestId('refund-spinner');
  readonly refundResult = this.page.getByTestId('refund-result');
  readonly backLink = this.page.getByRole('link', { name: '← Back to My Bookings' });

  /** A titled card on the page: "Event Details", "Customer Details", "Payment Summary"… */
  section(title: string) {
    return this.main
      .locator('div')
      .filter({ has: this.heading(title, 2) })
      .last();
  }

  async openFor(bookingId: number): Promise<void> {
    this.path = ROUTES.booking(bookingId);
    await this.open();
  }

  @step('check refund eligibility')
  async checkRefundEligibility(): Promise<void> {
    await this.checkRefundButton.click();
  }
}
