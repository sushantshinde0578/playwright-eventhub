import { TAGS } from '@/config/constants';
import { anEvent, uniqueId } from '@/data';
import { expect, test } from '@/fixtures';

test.describe('Event catalogue', { tag: [TAGS.regression] }, () => {
  test('search finds an event by its title', async ({ eventsPage, testData }) => {
    const event = await testData.createEvent();
    await eventsPage.open();

    await eventsPage.search(event.title);

    await expect(eventsPage.card(event.title).root).toBeVisible();
    await expect(eventsPage.eventCards).toHaveCount(1);
  });

  test('category filter narrows the results', async ({ eventsPage, testData }) => {
    const sports = await testData.createEvent(anEvent().inCategory('Sports').build());
    await eventsPage.open();
    await eventsPage.search(sports.title);

    await eventsPage.filterByCategory('Sports');
    await expect(eventsPage.card(sports.title).root).toBeVisible();

    await eventsPage.filterByCategory('Concert');
    await expect(eventsPage.noResultsState).toBeVisible();
  });

  test('city filter narrows the results', async ({ eventsPage, testData }) => {
    const event = await testData.createEvent(anEvent().inCity('Chennai').build());
    await eventsPage.open();
    await eventsPage.search(event.title);

    await eventsPage.filterByCity('Chennai');
    await expect(eventsPage.card(event.title).root).toBeVisible();

    await eventsPage.filterByCity('Delhi');
    await expect(eventsPage.noResultsState).toBeVisible();
  });

  test('a search with no matches shows the empty state, and clearing restores results', async ({
    eventsPage,
  }) => {
    await eventsPage.open();

    await eventsPage.search(`no-such-event-${uniqueId()}`);
    await expect(eventsPage.noResultsState).toBeVisible();
    await expect(eventsPage.eventCards).toHaveCount(0);

    await eventsPage.clearFiltersButton.click();
    await expect(eventsPage.eventCards.first()).toBeVisible();
  });

  test('card shows price and availability, and opens the detail page', async ({
    eventsPage,
    eventDetailPage,
    testData,
  }) => {
    const event = await testData.createEvent(anEvent().withPrice(75).withSeats(40).build());
    await eventsPage.open();
    await eventsPage.search(event.title);
    const card = eventsPage.card(event.title);

    await expect(card.root).toContainText('$75');
    await expect(card.root).toContainText('40 seats available');

    await card.bookNow();
    await expect(eventDetailPage.title).toHaveText(event.title);
  });

  test('unknown event id shows "Event not found"', async ({ eventDetailPage }) => {
    await eventDetailPage.openFor(2_000_000_000);

    await expect(eventDetailPage.notFoundState).toBeVisible();
  });
});
