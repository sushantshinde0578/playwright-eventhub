import { TAGS } from '@/config/constants';
import { EMPTY_STORAGE_STATE, expect, test, type KnownA11yIssue } from '@/fixtures';

/**
 * axe-core scans against WCAG 2.2 AA. Any violation fails the test, and the full
 * axe JSON is attached to the report. Violations already triaged are listed per
 * page as known issues: they are excluded so NEW regressions still fail, and each
 * shows up as an annotation until the product team fixes it.
 */
const LOW_CONTRAST: KnownA11yIssue = {
  ruleId: 'color-contrast',
  reason:
    'Muted gray/amber/emerald text and badges fall below 4.5:1 across the app (found 2026-12-11)',
};

const KNOWN_ISSUES: Record<string, readonly KnownA11yIssue[]> = {
  login: [LOW_CONTRAST],
  register: [LOW_CONTRAST],
  events: [
    LOW_CONTRAST,
    {
      ruleId: 'select-name',
      reason: 'Category and city filter <select>s have no accessible name (critical)',
    },
  ],
  eventDetail: [LOW_CONTRAST],
  bookings: [LOW_CONTRAST],
  adminEvents: [LOW_CONTRAST],
};

test.describe('Accessibility', { tag: [TAGS.a11y] }, () => {
  test.describe('public pages', () => {
    test.use({ storageState: EMPTY_STORAGE_STATE });

    test('login page', async ({ loginPage, scanA11y }) => {
      await loginPage.open();

      const results = await scanA11y({ knownIssues: KNOWN_ISSUES.login });

      expect(results).toHaveNoA11yViolations();
    });

    test('registration page', async ({ registerPage, scanA11y }) => {
      await registerPage.open();

      const results = await scanA11y({ knownIssues: KNOWN_ISSUES.register });

      expect(results).toHaveNoA11yViolations();
    });
  });

  test('event catalogue', async ({ eventsPage, scanA11y }) => {
    await eventsPage.open();
    await expect(eventsPage.eventCards.first()).toBeVisible();

    const results = await scanA11y({ knownIssues: KNOWN_ISSUES.events });

    expect(results).toHaveNoA11yViolations();
  });

  test('event detail and booking form', async ({ eventDetailPage, testData, scanA11y }) => {
    const event = await testData.createEvent();
    await eventDetailPage.openFor(event.id);

    const results = await scanA11y({ knownIssues: KNOWN_ISSUES.eventDetail });

    expect(results).toHaveNoA11yViolations();
  });

  test('my bookings', async ({ bookingsPage, testData, scanA11y }) => {
    await testData.createEventWithBooking();
    await bookingsPage.open();
    await expect(bookingsPage.bookingCards.first()).toBeVisible();

    const results = await scanA11y({ knownIssues: KNOWN_ISSUES.bookings });

    expect(results).toHaveNoA11yViolations();
  });

  test('admin events', async ({ adminEventsPage, scanA11y }) => {
    await adminEventsPage.open();

    const results = await scanA11y({ knownIssues: KNOWN_ISSUES.adminEvents });

    expect(results).toHaveNoA11yViolations();
  });
});
