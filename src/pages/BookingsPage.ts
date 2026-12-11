import { ROUTES } from '@/config/constants';
import { step } from '@/utils/step';
import { BasePage } from './BasePage';

export class BookingsPage extends BasePage {
  protected readonly path = ROUTES.bookings;
  readonly readyMarker = this.heading('My Bookings', 1);

  readonly bookingCards = this.page.getByTestId('booking-card');
  readonly clearAllButton = this.page.getByRole('button', { name: 'Clear all bookings' });
  readonly emptyState = this.heading('No bookings yet');
  readonly errorState = this.heading("Couldn't load bookings");
  readonly browseEventsLink = this.main.getByRole('link', { name: 'Browse Events' });

  card(bookingRef: string) {
    return this.bookingCards.filter({ hasText: bookingRef });
  }

  @step('open details of booking {0}')
  async openDetails(bookingRef: string): Promise<void> {
    await this.card(bookingRef).getByRole('link', { name: 'View Details' }).click();
  }

  @step('cancel booking {0}')
  async cancel(bookingRef: string): Promise<void> {
    await this.card(bookingRef).getByTestId('cancel-booking-btn').click();
    await this.dialog('Cancel this booking?').confirm();
  }
}
