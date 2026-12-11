import { API_ROUTES, TAGS } from '@/config/constants';
import { MOCK_EVENTS, paginatedBody } from '@/data';
import { EMPTY_STORAGE_STATE, expect, test } from '@/fixtures';

/**
 * Screenshot regression. Dynamic data is removed at the source (API responses are
 * mocked with fixed fixtures) and anything still volatile is masked.
 *
 * Baselines live in tests/visual/__screenshots__/<platform>/<project>/.
 * Update them deliberately: `npm run test:update-snapshots` (see README).
 */
test.describe('Visual regression', { tag: [TAGS.visual] }, () => {
  test.describe('signed out', () => {
    test.use({ storageState: EMPTY_STORAGE_STATE });

    test('login page', async ({ loginPage }) => {
      await loginPage.open();

      await expect(loginPage.page).toHaveScreenshot('login.png', {
        fullPage: true,
        mask: [loginPage.promoBanner],
      });
    });

    test('registration validation state', async ({ registerPage }) => {
      await registerPage.open();
      await registerPage.createAccountButton.click();

      await expect(registerPage.form).toHaveScreenshot('register-validation.png');
    });
  });

  test('event catalogue with fixed data', async ({ page, eventsPage, workerAccount }) => {
    await page.route(API_ROUTES.events, (route) =>
      route.fulfill({ json: paginatedBody(MOCK_EVENTS) }),
    );
    await eventsPage.open();
    await expect(eventsPage.eventCards).toHaveCount(MOCK_EVENTS.length);

    await expect(page).toHaveScreenshot('events-catalogue.png', {
      fullPage: true,
      mask: [eventsPage.navBar.userEmail(workerAccount.credentials.email)],
    });
  });

  test('empty bookings state', async ({ page, bookingsPage, workerAccount }) => {
    await page.route(API_ROUTES.bookings, (route) => route.fulfill({ json: paginatedBody([]) }));
    await bookingsPage.open();
    await expect(bookingsPage.emptyState).toBeVisible();

    await expect(bookingsPage.main).toHaveScreenshot('bookings-empty.png', {
      mask: [bookingsPage.navBar.userEmail(workerAccount.credentials.email)],
    });
  });
});
