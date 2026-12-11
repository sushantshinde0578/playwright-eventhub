import { AUTH, ROUTES, TAGS } from '@/config/constants';
import { EMPTY_STORAGE_STATE, expect, test } from '@/fixtures';

test.describe('Access control', { tag: [TAGS.security, TAGS.regression] }, () => {
  test.describe('unauthenticated visitor', () => {
    test.use({ storageState: EMPTY_STORAGE_STATE });

    const protectedRoutes = [
      ROUTES.home,
      ROUTES.events,
      ROUTES.bookings,
      ROUTES.adminEvents,
      ROUTES.event(1),
      ROUTES.booking(1),
    ];
    for (const route of protectedRoutes) {
      test(`is redirected from ${route} to login`, async ({ page, loginPage }) => {
        await page.goto(route);

        await expect(page).toHaveURL(ROUTES.login);
        await expect(loginPage.readyMarker).toBeVisible();
      });
    }

    test('with a forged token is sent back to login', async ({ page, loginPage }) => {
      // Plant the token once; an init script would re-plant it on every redirect.
      await loginPage.open();
      await page.evaluate(
        ([key, token]) => {
          window.localStorage.setItem(key, token);
        },
        [AUTH.tokenStorageKey, 'eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOjF9.forged-signature'] as const,
      );

      await page.goto(ROUTES.bookings);

      await expect(page).toHaveURL(ROUTES.login);
      await expect(loginPage.readyMarker).toBeVisible();
    });
  });

  test('logging out ends the session', async ({ homePage, page }) => {
    await homePage.open();

    await homePage.navBar.logout();
    await expect(page).toHaveURL(ROUTES.login);

    await page.goto(ROUTES.bookings);
    await expect(page).toHaveURL(ROUTES.login);
  });
});
