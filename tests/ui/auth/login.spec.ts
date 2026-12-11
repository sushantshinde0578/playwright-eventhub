import { APP_RULES, ROUTES, TAGS } from '@/config/constants';
import { buildNewUser } from '@/data';
import { EMPTY_STORAGE_STATE, expect, test } from '@/fixtures';

test.use({ storageState: EMPTY_STORAGE_STATE });

test.describe('Login', { tag: [TAGS.regression] }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
  });

  test('valid credentials sign the user in', async ({
    loginPage,
    homePage,
    page,
    workerAccount,
  }) => {
    await loginPage.signInAs(workerAccount.credentials);

    await expect(page).toHaveURL(ROUTES.home);
    await homePage.navBar.expand();
    await expect(homePage.navBar.userEmail(workerAccount.credentials.email)).toBeVisible();
  });

  test('wrong password shows an error and stays on login', async ({
    loginPage,
    page,
    workerAccount,
  }) => {
    await loginPage.signInAs({ ...workerAccount.credentials, password: 'Wrong-Password1!' });

    await expect(loginPage.toast.message('Invalid email or password')).toBeVisible();
    await expect(page).toHaveURL(ROUTES.login);
  });

  test('unknown account is rejected', async ({ loginPage, page }) => {
    await loginPage.signInAs(buildNewUser());

    await expect(loginPage.toast.message('Invalid email or password')).toBeVisible();
    await expect(page).toHaveURL(ROUTES.login);
  });

  test('empty submit shows field validation', async ({ loginPage }) => {
    await loginPage.submitEmpty();

    await expect(loginPage.validationError('Enter a valid email')).toBeVisible();
    await expect(
      loginPage.validationError(
        `Password must be at least ${APP_RULES.minLoginPasswordLength} characters`,
      ),
    ).toBeVisible();
  });

  test('malformed email is rejected client-side', async ({ loginPage }) => {
    await loginPage.signInAs({ email: 'not-an-email', password: 'whatever1' });

    await expect(loginPage.validationError('Enter a valid email')).toBeVisible();
  });

  test.describe('password length boundary', () => {
    const min = APP_RULES.minLoginPasswordLength;
    const cases = [
      { length: min - 1, showsLengthError: true },
      { length: min, showsLengthError: false },
    ];
    for (const { length, showsLengthError } of cases) {
      test(`${length}-character password ${showsLengthError ? 'fails' : 'passes'} client validation`, async ({
        loginPage,
      }) => {
        await loginPage.signInAs({ email: 'someone@example.com', password: 'x'.repeat(length) });

        const lengthError = loginPage.validationError(`at least ${min} characters`);
        await expect(lengthError).toBeVisible({ visible: showsLengthError });
      });
    }
  });

  test('links to registration', async ({ loginPage, registerPage, page }) => {
    await loginPage.registerLink.click();

    await expect(page).toHaveURL(ROUTES.register);
    await expect(registerPage.readyMarker).toBeVisible();
  });
});
