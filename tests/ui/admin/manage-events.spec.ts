import { TAGS } from '@/config/constants';
import { anEvent } from '@/data';
import { expect, test } from '@/fixtures';
import { formatShortDate } from '@/utils/date';
import { formatUsd } from '@/utils/format';

test.describe('Manage events (admin)', { tag: [TAGS.regression] }, () => {
  test.beforeEach(async ({ adminEventsPage }) => {
    await adminEventsPage.open();
  });

  test('creates an event through the form', async ({ adminEventsPage, testData }) => {
    const event = anEvent().withPrice(45).withSeats(60).build();
    testData.trackEventByTitle(event.title);

    await adminEventsPage.createEvent(event);

    await expect(adminEventsPage.toast.message('Event created!')).toBeVisible();
    const row = adminEventsPage.row(event.title);
    await expect(row).toBeVisible();
    await expect(await adminEventsPage.eventsTable.cell(event.title, 'Price')).toHaveText(
      formatUsd(45),
    );
    await expect(await adminEventsPage.eventsTable.cell(event.title, 'Seats')).toHaveText('60/60');
    await expect(await adminEventsPage.eventsTable.cell(event.title, 'Date')).toHaveText(
      formatShortDate(new Date(event.eventDate)),
    );
  });

  test('empty submit shows required-field validation', async ({ adminEventsPage }) => {
    await adminEventsPage.submitButton.click();

    for (const message of [
      'Title is required',
      'City is required',
      'Venue is required',
      'Event date is required',
    ]) {
      await expect(adminEventsPage.form.validationError(message)).toBeVisible();
    }
  });

  test.describe('numeric boundaries', () => {
    const cases = [
      { field: 'price', value: -1, error: 'Enter a valid price (≥ 0)', valid: false },
      { field: 'price', value: 0, error: 'Enter a valid price (≥ 0)', valid: true },
      { field: 'seats', value: 0, error: 'Must have at least 1 seat', valid: false },
      { field: 'seats', value: 1, error: 'Must have at least 1 seat', valid: true },
    ] as const;
    for (const { field, value, error, valid } of cases) {
      test(`${field} = ${value} is ${valid ? 'accepted' : 'rejected'}`, async ({
        adminEventsPage,
      }) => {
        await adminEventsPage.fillEventForm(
          field === 'price' ? { price: value } : { totalSeats: value },
        );
        await adminEventsPage.submitButton.click();

        await expect(adminEventsPage.form.validationError(error)).toBeVisible({ visible: !valid });
      });
    }
  });

  test('edits an existing event', async ({ adminEventsPage, testData }) => {
    const event = await testData.createEvent();
    const newTitle = `${event.title} (edited)`;
    await adminEventsPage.open();

    await adminEventsPage.startEditing(event.title);
    await adminEventsPage.fillEventForm({ title: newTitle });
    await adminEventsPage.submitButton.click();

    await expect(adminEventsPage.toast.message('Event updated!')).toBeVisible();
    await expect(adminEventsPage.row(newTitle)).toBeVisible();
  });

  test('deletes an event after confirmation', async ({ adminEventsPage, testData }) => {
    const event = await testData.createEvent();
    await adminEventsPage.open();

    await adminEventsPage.deleteEvent(event.title);

    await expect(adminEventsPage.toast.message('Event deleted')).toBeVisible();
    await expect(adminEventsPage.row(event.title)).toBeHidden();
  });

  test('featured events are read-only', async ({ adminEventsPage }) => {
    const featuredRow = adminEventsPage.eventsTable.row(/Featured/).first();

    await expect(featuredRow).toContainText('Read-only');
    await expect(featuredRow.getByTestId('edit-event-btn')).toBeHidden();
  });
});
