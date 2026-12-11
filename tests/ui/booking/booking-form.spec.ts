import { APP_RULES, ROUTES, TAGS } from '@/config/constants';
import { anEvent, buildCustomer } from '@/data';
import { expect, test } from '@/fixtures';
import { formatUsd } from '@/utils/format';

test.describe('Booking form', { tag: [TAGS.regression] }, () => {
  test('books tickets and shows a confirmation with a reference', async ({
    eventDetailPage,
    bookingService,
    testData,
  }) => {
    const event = await testData.createEvent(anEvent().withPrice(120).withSeats(20).build());
    await eventDetailPage.openFor(event.id);

    await eventDetailPage.book(buildCustomer(), 2);

    await expect(eventDetailPage.heading(/Booking Confirmed/)).toBeVisible();
    await expect(eventDetailPage.confirmation).toContainText(formatUsd(240));
    const ref = (await eventDetailPage.bookingRef.textContent()) ?? '';
    const { body } = await bookingService.getByRef(ref);
    expect(body.data).toMatchObject({ eventId: event.id, quantity: 2, status: 'confirmed' });
  });

  test('empty submit shows every validation message', async ({ eventDetailPage, testData }) => {
    const event = await testData.createEvent();
    await eventDetailPage.openFor(event.id);

    await eventDetailPage.bookingForm.submit();

    const form = eventDetailPage.bookingForm;
    await expect(form.validationError('Name must be at least 2 chars')).toBeVisible();
    await expect(form.validationError('Enter a valid email')).toBeVisible();
    await expect(form.validationError('Enter a valid 10-digit phone')).toBeVisible();
  });

  test.describe('phone number boundary', () => {
    const cases = [
      { phone: '9'.repeat(APP_RULES.minPhoneDigits - 1), valid: false },
      { phone: '9'.repeat(APP_RULES.minPhoneDigits), valid: true },
    ];
    for (const { phone, valid } of cases) {
      test(`${phone.length} digits is ${valid ? 'accepted' : 'rejected'}`, async ({
        eventDetailPage,
        testData,
      }) => {
        const event = await testData.createEvent();
        await eventDetailPage.openFor(event.id);

        await eventDetailPage.bookingForm.fillCustomer(buildCustomer({ customerPhone: phone }));
        await eventDetailPage.bookingForm.submit();

        await expect(
          eventDetailPage.bookingForm.validationError('Enter a valid 10-digit phone'),
        ).toBeVisible({ visible: !valid });
      });
    }
  });

  test('quantity is capped at the per-booking maximum', async ({ eventDetailPage, testData }) => {
    const max = APP_RULES.maxTicketsPerBooking;
    const event = await testData.createEvent(
      anEvent()
        .withSeats(max * 5)
        .build(),
    );
    await eventDetailPage.openFor(event.id);
    const form = eventDetailPage.bookingForm;

    await expect(form.decreaseButton).toBeDisabled();
    await expect(form.maxTicketsHint(max)).toBeVisible();

    await form.setQuantity(max);
    await expect(form.increaseButton).toBeDisabled();
    await expect(form.priceBreakdown(`× ${max} tickets`)).toBeVisible();
  });

  test('quantity is capped by the seats left when fewer than the maximum', async ({
    eventDetailPage,
    testData,
  }) => {
    const event = await testData.createEvent(anEvent().withSeats(3).build());
    await eventDetailPage.openFor(event.id);
    const form = eventDetailPage.bookingForm;

    await expect(form.maxTicketsHint(3)).toBeVisible();
    await form.setQuantity(3);
    await expect(form.increaseButton).toBeDisabled();
  });

  test('"View My Bookings" leads to the new booking', async ({
    eventDetailPage,
    bookingsPage,
    page,
    testData,
  }) => {
    const event = await testData.createEvent();
    await eventDetailPage.openFor(event.id);
    await eventDetailPage.book(buildCustomer());
    const ref = (await eventDetailPage.bookingRef.textContent()) ?? '';

    await eventDetailPage.viewMyBookingsLink.click();

    await expect(page).toHaveURL(ROUTES.bookings);
    await expect(bookingsPage.card(ref)).toBeVisible();
  });
});
