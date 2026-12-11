import { APP_RULES, TAGS } from '@/config/constants';
import { expect, test } from '@/fixtures';

/**
 * The refund check is a client-side timer (4 s). page.clock lets the test jump
 * straight past it — no waiting, no sleeps, and the spinner state is observable.
 */
test.describe('Refund eligibility', { tag: [TAGS.regression] }, () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install();
  });

  test('single-ticket booking is eligible', async ({ bookingDetailPage, page, testData }) => {
    const { booking } = await testData.createEventWithBooking(undefined, { quantity: 1 });
    await bookingDetailPage.openFor(booking.id);

    await bookingDetailPage.checkRefundEligibility();
    await expect(bookingDetailPage.refundSpinner).toBeVisible();

    await page.clock.runFor(APP_RULES.refundCheckDelayMs);

    await expect(bookingDetailPage.refundSpinner).toBeHidden();
    await expect(bookingDetailPage.refundResult).toContainText('Eligible for refund.');
  });

  test('group booking is not eligible', async ({ bookingDetailPage, page, testData }) => {
    const { booking } = await testData.createEventWithBooking(undefined, { quantity: 3 });
    await bookingDetailPage.openFor(booking.id);

    await bookingDetailPage.checkRefundEligibility();
    await page.clock.runFor(APP_RULES.refundCheckDelayMs);

    await expect(bookingDetailPage.refundResult).toContainText('Not eligible for refund.');
    await expect(bookingDetailPage.refundResult).toContainText('Group bookings (3 tickets)');
  });

  test('result is not shown before the check completes', async ({
    bookingDetailPage,
    page,
    testData,
  }) => {
    const { booking } = await testData.createEventWithBooking(undefined, { quantity: 1 });
    await bookingDetailPage.openFor(booking.id);
    // Freeze time so only runFor() advances it; real time spent between the click
    // and runFor() would otherwise count toward the 4 s timer on slower engines.
    await page.clock.pauseAt(Date.now() + 1_000);

    await bookingDetailPage.checkRefundEligibility();
    await page.clock.runFor(APP_RULES.refundCheckDelayMs - 1);

    await expect(bookingDetailPage.refundSpinner).toBeVisible();
    await expect(bookingDetailPage.refundResult).toBeHidden();

    await page.clock.runFor(1);
    await expect(bookingDetailPage.refundResult).toContainText('Eligible for refund.');
  });
});
