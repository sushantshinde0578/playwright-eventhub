import { TAGS } from '@/config/constants';
import { anEvent } from '@/data';
import { expect, test } from '@/fixtures';
import { formatUsd } from '@/utils/format';

/** Hybrid: arrange through the API (fast, precise), verify through the UI (what users see). */
test.describe('API-seeded data in the UI', { tag: [TAGS.hybrid, TAGS.regression] }, () => {
  test('event created via API appears in the catalogue and admin table', async ({
    eventsPage,
    adminEventsPage,
    testData,
  }) => {
    const event = await testData.createEvent(
      anEvent().inCategory('Workshop').withPrice(99).build(),
    );

    await eventsPage.open();
    await eventsPage.search(event.title);
    const card = eventsPage.card(event.title);
    await expect(card.root).toBeVisible();
    await expect(card.categoryBadge('Workshop')).toBeVisible();
    await expect(card.root).toContainText(formatUsd(99));

    await adminEventsPage.open();
    await expect(adminEventsPage.row(event.title)).toBeVisible();
  });

  test('booking created via API reduces seats shown in the UI', async ({
    eventDetailPage,
    testData,
  }) => {
    const { event } = await testData.createEventWithBooking(anEvent().withSeats(30).build(), {
      quantity: 4,
    });

    await eventDetailPage.openFor(event.id);

    await expect(eventDetailPage.detail('Available')).toHaveText('26 / 30 seats');
  });

  test('event deleted via API disappears from the UI', async ({
    eventsPage,
    eventService,
    testData,
  }) => {
    const event = await testData.createEvent();
    await eventService.delete(event.id);

    await eventsPage.open();
    await eventsPage.search(event.title);

    await expect(eventsPage.noResultsState).toBeVisible();
  });
});
