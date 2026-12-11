import { TAGS } from '@/config/constants';
import { EMPTY_STORAGE_STATE, expect, test } from '@/fixtures';

test.use({ storageState: EMPTY_STORAGE_STATE });

test.describe('New tab', { tag: [TAGS.regression] }, () => {
  test('API documentation opens in a new tab', async ({ loginPage, page }) => {
    await loginPage.open();

    const popupPromise = page.waitForEvent('popup');
    await loginPage.apiDocsLink.click();
    const docs = await popupPromise;

    await expect(docs).toHaveTitle('EventHub API Docs');
    await expect(docs.getByRole('heading', { name: /EventHub API/ }).first()).toBeVisible();
    await expect(page).toHaveURL(/\/login$/); // original tab is untouched
  });
});
