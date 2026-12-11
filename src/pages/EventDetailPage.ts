import type { Locator } from '@playwright/test';
import { BookingForm } from '@/components';
import { ROUTES } from '@/config/constants';
import type { CustomerDetails } from '@/data';
import { BOOKING_REF_PATTERN } from '@/schemas';
import { step } from '@/utils/step';
import { BasePage } from './BasePage';

export class EventDetailPage extends BasePage {
  protected path: string = ROUTES.events;
  readonly readyMarker: Locator = this.page
    .getByRole('heading', { level: 1 })
    .or(this.heading('Event not found'));

  readonly title = this.page.getByRole('heading', { level: 1 });
  readonly breadcrumb = this.main.getByRole('navigation');
  readonly bookingForm = new BookingForm(
    // Innermost panel holding both the "Book Tickets" heading and the form controls.
    this.main
      .locator('div')
      .filter({ has: this.heading('Book Tickets') })
      .filter({ has: this.page.getByRole('button', { name: 'Confirm Booking' }) })
      .last(),
  );
  readonly notFoundState = this.heading('Event not found');

  readonly confirmation = this.main
    .locator('div')
    .filter({ has: this.heading(/Booking Confirmed/) })
    .last();
  readonly bookingRef = this.confirmation.getByText(BOOKING_REF_PATTERN);
  readonly viewMyBookingsLink = this.page.getByRole('link', { name: 'View My Bookings' });

  /** Detail value rendered under a label such as "Available" or "City". */
  detail(label: string) {
    // Innermost block holding the label paragraph; its last paragraph is the value.
    return this.main
      .locator('div')
      .filter({
        has: this.page.getByRole('paragraph').filter({ hasText: new RegExp(`^${label}$`) }),
      })
      .last()
      .getByRole('paragraph')
      .last();
  }

  async openFor(eventId: number): Promise<void> {
    this.path = ROUTES.event(eventId);
    await this.open();
  }

  @step('book {1} ticket(s) for {0.customerName}')
  async book(customer: CustomerDetails, quantity = 1): Promise<void> {
    await this.bookingForm.setQuantity(quantity);
    await this.bookingForm.fillCustomer(customer);
    await this.bookingForm.submit();
  }
}
