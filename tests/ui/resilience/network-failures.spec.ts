import { API_ROUTES, TAGS } from '@/config/constants';
import { MOCK_EVENTS, paginatedBody, SERVER_ERROR_BODY } from '@/data';
import { expect, test } from '@/fixtures';

/**
 * States that cannot be produced reliably against a shared live server are
 * simulated with page.route(): 5xx errors, dropped connections, latency, empty data.
 */
test.describe('Network resilience', { tag: [TAGS.resilience, TAGS.regression] }, () => {
  test('events API 500 shows an error state', async ({ page, eventsPage }) => {
    await page.route(API_ROUTES.events, (route) =>
      route.fulfill({ status: 500, json: SERVER_ERROR_BODY }),
    );

    await eventsPage.open();

    await expect(eventsPage.errorState).toBeVisible();
    await expect(eventsPage.eventCards).toHaveCount(0);
  });

  test('dropped bookings request shows an error state', async ({ page, bookingsPage }) => {
    await page.route(API_ROUTES.bookings, (route) => route.abort('connectionfailed'));

    await bookingsPage.open();

    await expect(bookingsPage.errorState).toBeVisible();
  });

  test('slow events API shows a loading state, then the results', async ({ page, eventsPage }) => {
    // Hold the response until the test has observed the loading UI — deterministic,
    // unlike an arbitrary server-side delay.
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route(API_ROUTES.events, async (route) => {
      await gate;
      await route.fulfill({ json: paginatedBody(MOCK_EVENTS) });
    });

    await page.goto('/events');
    await expect(eventsPage.readyMarker).toBeVisible();
    await expect(eventsPage.eventCards).toHaveCount(0);

    release();

    await expect(eventsPage.eventCards).toHaveCount(MOCK_EVENTS.length);
  });

  test('empty bookings response shows the empty state', async ({ page, bookingsPage }) => {
    await page.route(API_ROUTES.bookings, (route) => route.fulfill({ json: paginatedBody([]) }));

    await bookingsPage.open();

    await expect(bookingsPage.emptyState).toBeVisible();
    await expect(bookingsPage.browseEventsLink).toBeVisible();
  });

  test('failed booking submission surfaces the server error', async ({
    page,
    eventDetailPage,
    testData,
  }) => {
    const event = await testData.createEvent();
    // Exact path (no query string) = only the POST that creates a booking.
    await page.route('**/api/bookings', (route) =>
      route.fulfill({ status: 500, json: SERVER_ERROR_BODY }),
    );
    await eventDetailPage.openFor(event.id);

    await eventDetailPage.book({
      customerName: 'Network Failure',
      customerEmail: 'failure@example.com',
      customerPhone: '9876543210',
    });

    await expect(eventDetailPage.toast.message(/Internal server error|went wrong/i)).toBeVisible();
    await expect(eventDetailPage.heading(/Booking Confirmed/)).toBeHidden();
  });
});
