import { ROUTES, TAGS } from '@/config/constants';
import { expect, test } from '@/fixtures';
import { formatUsd } from '@/utils/format';

test.describe('My Bookings', { tag: [TAGS.regression] }, () => {
  test('lists a booking with its details', async ({ bookingsPage, testData }) => {
    const { event, booking } = await testData.createEventWithBooking(undefined, { quantity: 2 });

    await bookingsPage.open();

    const card = bookingsPage.card(booking.bookingRef);
    await expect(card).toContainText(event.title);
    await expect(card).toContainText('confirmed');
    await expect(card).toContainText('2 tickets');
    await expect(card).toContainText(formatUsd(booking.totalPrice));
  });

  test('detail page shows customer and payment information', async ({
    bookingsPage,
    bookingDetailPage,
    page,
    testData,
  }) => {
    const { booking } = await testData.createEventWithBooking(undefined, { quantity: 2 });
    await bookingsPage.open();

    await bookingsPage.openDetails(booking.bookingRef);

    await expect(page).toHaveURL(ROUTES.booking(booking.id));
    await expect(bookingDetailPage.section('Customer Details')).toContainText(
      booking.customerEmail,
    );
    await expect(bookingDetailPage.section('Payment Summary')).toContainText(
      formatUsd(booking.totalPrice),
    );
  });

  test('cancelling a booking removes it and restores seats', async ({
    bookingsPage,
    eventService,
    testData,
  }) => {
    const { event, booking } = await testData.createEventWithBooking(undefined, { quantity: 2 });
    await bookingsPage.open();

    await bookingsPage.cancel(booking.bookingRef);

    await expect(bookingsPage.toast.message('Booking cancelled successfully')).toBeVisible();
    await expect(bookingsPage.card(booking.bookingRef)).toBeHidden();
    await expect
      .poll(async () => (await eventService.get(event.id)).body.data.availableSeats)
      .toBe(event.totalSeats);
  });

  test('dismissing the cancel dialog keeps the booking', async ({ bookingsPage, testData }) => {
    const { booking } = await testData.createEventWithBooking();
    await bookingsPage.open();

    await bookingsPage.card(booking.bookingRef).getByTestId('cancel-booking-btn').click();
    const dialog = bookingsPage.dialog('Cancel this booking?');
    await expect(dialog.root).toBeVisible();
    await dialog.dismiss();

    await expect(dialog.root).toBeHidden();
    await expect(bookingsPage.card(booking.bookingRef)).toBeVisible();
  });

  test('unknown booking id shows "Booking not found"', async ({ bookingDetailPage }) => {
    await bookingDetailPage.openFor(2_000_000_000);

    await expect(bookingDetailPage.notFoundState).toBeVisible();
  });
});
