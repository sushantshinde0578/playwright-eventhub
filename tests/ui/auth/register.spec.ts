import { ROUTES, TAGS } from '@/config/constants';
import { buildNewUser, PASSWORD_RULES } from '@/data';
import { EMPTY_STORAGE_STATE, expect, test } from '@/fixtures';

test.use({ storageState: EMPTY_STORAGE_STATE });

test.describe('Registration', { tag: [TAGS.regression] }, () => {
  test.beforeEach(async ({ registerPage }) => {
    await registerPage.open();
  });

  test('shows the password policy', async ({ registerPage }) => {
    for (const rule of PASSWORD_RULES) {
      await expect(registerPage.passwordRule(rule)).toBeVisible();
    }
  });

  test('empty submit shows validation', async ({ registerPage }) => {
    await registerPage.createAccountButton.click();

    await expect(registerPage.validationError('Enter a valid email')).toBeVisible();
    await expect(
      registerPage.validationError('Password does not meet the requirements below'),
    ).toBeVisible();
  });

  test('weak password is rejected', async ({ registerPage }) => {
    await registerPage.register({ email: 'weak@example.com', password: 'abc' });

    await expect(
      registerPage.validationError('Password does not meet the requirements below'),
    ).toBeVisible();
  });

  test('mismatched confirmation is rejected', async ({ registerPage }) => {
    const user = buildNewUser();

    await registerPage.register(user, `${user.password}-different`);

    await expect(registerPage.validationError('Passwords do not match')).toBeVisible();
  });

  test('already-registered email is rejected', async ({ registerPage, page, workerAccount }) => {
    await registerPage.register(workerAccount.credentials);

    await expect(registerPage.toast.message(/already registered/i)).toBeVisible();
    await expect(page).toHaveURL(ROUTES.register);
  });

  test('new user can register and is signed in', async ({
    registerPage,
    homePage,
    page,
    browserName,
    isMobile,
  }) => {
    // Creates a real account on the shared demo server: one engine is enough.
    test.skip(
      browserName !== 'chromium' || isMobile,
      'Creates a permanent account; run once per suite',
    );
    const user = buildNewUser();

    await registerPage.register(user);

    await expect(page).not.toHaveURL(ROUTES.register);
    await homePage.navBar.expand();
    await expect(homePage.navBar.userEmail(user.email)).toBeVisible();
  });
});
