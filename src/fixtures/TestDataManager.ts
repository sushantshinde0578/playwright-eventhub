import type { TestInfo } from '@playwright/test';
import { ApiError, type BookingService, type EventService } from '@/api';
import { anEvent, buildBooking } from '@/data';
import type { Booking, CreateBookingInput, CreateEventInput, Event } from '@/schemas';
import { createLogger } from '@/utils/logger';
import { retry } from '@/utils/retry';
import { runStep } from '@/utils/step';

const log = createLogger('test-data');

interface Cleanup {
  readonly label: string;
  readonly run: () => Promise<unknown>;
}

/**
 * Creates the data a test needs through the API and guarantees it is removed in
 * fixture teardown — even when the test fails. Data created through the UI can be
 * registered for cleanup with `trackEventByTitle`.
 */
export class TestDataManager {
  private readonly cleanups: Cleanup[] = [];

  constructor(
    private readonly events: EventService,
    private readonly bookings: BookingService,
    private readonly testInfo: TestInfo,
  ) {}

  createEvent(input: CreateEventInput = anEvent().build()): Promise<Event> {
    return runStep(`seed event "${input.title}"`, async () => {
      const { body } = await this.events.create(input);
      this.trackEvent(body.data.id);
      return body.data;
    });
  }

  createBooking(eventId: number, overrides: Partial<CreateBookingInput> = {}): Promise<Booking> {
    return runStep(`seed booking for event ${eventId}`, async () => {
      const { body } = await this.bookings.create(buildBooking(eventId, overrides));
      const id = body.data.id;
      this.register(`booking ${id}`, () => this.bookings.cancel(id));
      return body.data;
    });
  }

  async createEventWithBooking(
    event: CreateEventInput = anEvent().build(),
    booking: Partial<CreateBookingInput> = {},
  ): Promise<{ event: Event; booking: Booking }> {
    const created = await this.createEvent(event);
    return { event: created, booking: await this.createBooking(created.id, booking) };
  }

  trackEvent(id: number): void {
    this.register(`event ${id}`, () => this.events.delete(id));
  }

  /** For events created through the UI, where the id is not known up front. */
  trackEventByTitle(title: string): void {
    this.register(`event "${title}"`, async () => {
      const owned = await this.events.listOwned();
      await Promise.all(
        owned.filter((e) => e.title === title).map((e) => this.events.delete(e.id)),
      );
    });
  }

  /** Runs registered cleanups newest-first. Already-deleted data (404) is fine. */
  async cleanup(): Promise<void> {
    const failures: string[] = [];
    for (const { label, run } of this.cleanups.reverse()) {
      try {
        await retry(run, { label: `cleanup ${label}`, retryIf: (e) => !isNotFound(e) });
      } catch (error) {
        if (isNotFound(error)) continue;
        failures.push(`${label}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    if (failures.length) {
      // Do not fail the test for teardown problems — the setup project wipes each
      // sandbox before the next run — but make the leak visible in the report.
      log.warn('Test data cleanup incomplete', failures);
      this.testInfo.annotations.push({ type: 'cleanup-warning', description: failures.join('\n') });
    }
  }

  private register(label: string, run: () => Promise<unknown>): void {
    this.cleanups.push({ label, run });
  }
}

function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.response.status === 404;
}
