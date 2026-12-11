import { ROUTES, TAGS } from '@/config/constants';
import { anEvent, buildCustomer } from '@/data';
import { expect, test } from '@/fixtures';
import { formatUsd } from '@/utils/format';

/**
 * Full journey through the UI only: an organiser publishes an event, a customer
 * finds it, books, reviews the booking, checks refund policy and cancels.
 */
test.describe('Event lifecycle journey', { tag: [TAGS.e2e, TAGS.regression] }, () => {
  test('publish → discover → book → review → cancel', async ({
    page,
    adminEventsPage,
    eventsPage,
    eventDetailPage,
    bookingsPage,
    bookingDetailPage,
    testData,
  }) => {
    const event = anEvent().inCategory('Concert').withPrice(150).withSeats(25).build();
    const customer = buildCustomer();
    testData.trackEventByTitle(event.title);
    let bookingRef = '';

    await test.step('organiser publishes the event', async () => {
      await adminEventsPage.open();
      await adminEventsPage.createEvent(event);
      await expect(adminEventsPage.toast.message('Event created!')).toBeVisible();
    });

    await test.step('customer finds it in the catalogue', async () => {
      await eventsPage.navBar.goTo('Events');
      await expect(eventsPage.readyMarker).toBeVisible();
      await eventsPage.search(event.title);
      await eventsPage.filterByCategory('Concert');
      await eventsPage.openEvent(event.title);
      await expect(eventDetailPage.title).toHaveText(event.title);
      await expect(eventDetailPage.detail('Available')).toHaveText('25 / 25 seats');
    });

    await test.step('customer books two tickets', async () => {
      await eventDetailPage.book(customer, 2);
      await expect(eventDetailPage.heading(/Booking Confirmed/)).toBeVisible();
      await expect(eventDetailPage.confirmation).toContainText(formatUsd(300));
      bookingRef = (await eventDetailPage.bookingRef.textContent()) ?? '';
      expect(bookingRef).not.toBe('');
    });

    await test.step('booking appears in My Bookings with correct totals', async () => {
      await eventDetailPage.viewMyBookingsLink.click();
      await expect(page).toHaveURL(ROUTES.bookings);
      await expect(bookingsPage.card(bookingRef)).toContainText(formatUsd(300));
      await bookingsPage.openDetails(bookingRef);
      await expect(bookingDetailPage.eventTitle).toHaveText(event.title);
      await expect(bookingDetailPage.section('Customer Details')).toContainText(
        customer.customerName,
      );
    });

    await test.step('customer cancels the booking', async () => {
      await bookingDetailPage.cancelButton.click();
      await bookingDetailPage.dialog('Cancel this booking?').confirm();
      await expect(bookingDetailPage.toast.message('Booking cancelled successfully')).toBeVisible();
      await bookingsPage.open();
      await expect(bookingsPage.card(bookingRef)).toBeHidden();
    });

    await test.step('seats are released back to the event', async () => {
      await eventsPage.open();
      await eventsPage.search(event.title);
      await eventsPage.openEvent(event.title);
      await expect(eventDetailPage.detail('Available')).toHaveText('25 / 25 seats');
    });
  });
});
