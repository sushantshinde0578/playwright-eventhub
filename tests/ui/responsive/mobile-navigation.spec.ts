import { ROUTES, TAGS } from '@/config/constants';
import { buildCustomer } from '@/data';
import { expect, test } from '@/fixtures';

/** Runs only in the mobile-chrome / mobile-safari projects (see playwright.config.ts). */
test.describe('Mobile layout', { tag: [TAGS.mobile, TAGS.regression] }, () => {
  test.beforeEach(({ isMobile }) => {
    test.skip(!isMobile, 'Mobile-only layout checks');
  });

  test('navigation collapses behind a menu toggle', async ({ homePage }) => {
    await homePage.open();
    const nav = homePage.navBar;

    await expect(nav.menuToggle).toBeVisible();
    await expect(nav.link('My Bookings')).toBeHidden();

    await nav.menuToggle.click();
    await expect(nav.link('My Bookings')).toBeVisible();
  });

  test('menu navigates between sections', async ({ homePage, bookingsPage, page }) => {
    await homePage.open();

    await homePage.navBar.goTo('My Bookings');

    await expect(page).toHaveURL(ROUTES.bookings);
    await expect(bookingsPage.readyMarker).toBeVisible();
  });

  test('booking flow works on a phone', async ({ eventDetailPage, testData }) => {
    const event = await testData.createEvent();
    await eventDetailPage.openFor(event.id);

    await eventDetailPage.book(buildCustomer());

    await expect(eventDetailPage.heading(/Booking Confirmed/)).toBeVisible();
    await expect(eventDetailPage.bookingRef).toBeVisible();
  });
});
