import { ROUTES, TAGS } from '@/config/constants';
import { EMPTY_STORAGE_STATE, expect, test } from '@/fixtures';

/**
 * Smoke: the handful of checks that prove the deployment is usable.
 * Fast, read-mostly, and run on every commit (`npm run test:smoke`).
 */
test.describe('Critical path', { tag: [TAGS.smoke] }, () => {
  test.describe('signed out', () => {
    test.use({ storageState: EMPTY_STORAGE_STATE });

    test('user can sign in and reach the home page', async ({
      loginPage,
      homePage,
      page,
      workerAccount,
    }) => {
      await loginPage.open();
      await loginPage.signInAs(workerAccount.credentials);

      await expect(page).toHaveURL(ROUTES.home);
      await expect(homePage.readyMarker).toBeVisible();
    });
  });

  test('event catalogue lists events', async ({ eventsPage }) => {
    await eventsPage.open();

    await expect(eventsPage.eventCards.first()).toBeVisible();
  });

  test('event detail page offers booking', async ({ eventsPage, eventDetailPage, testData }) => {
    const event = await testData.createEvent();

    await eventDetailPage.openFor(event.id);

    await expect(eventDetailPage.title).toHaveText(event.title);
    await expect(eventDetailPage.bookingForm.confirmButton).toBeEnabled();
    await expect(eventsPage.navBar.brandLink).toBeVisible();
  });

  test('My Bookings page loads', async ({ bookingsPage }) => {
    await bookingsPage.open();

    await expect(bookingsPage.readyMarker).toBeVisible();
  });
});
