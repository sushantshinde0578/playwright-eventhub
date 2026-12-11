import { APP_RULES, TAGS } from '@/config/constants';
import { env } from '@/config/env';
import { anEvent, buildBooking } from '@/data';
import { expect, test } from '@/fixtures';
import {
  BOOKING_REF_PATTERN,
  bookingListResponseSchema,
  bookingResponseSchema,
  errorResponseSchema,
  validationErrorResponseSchema,
} from '@/schemas';

test.describe('Bookings API', { tag: [TAGS.api, TAGS.regression] }, () => {
  test('POST /bookings books seats and prices the order', async ({
    api,
    eventService,
    testData,
  }) => {
    const event = await testData.createEvent(anEvent().withPrice(250).withSeats(20).build());

    const response = await api.post('bookings', { data: buildBooking(event.id, { quantity: 3 }) });

    expect(response.status).toBe(201);
    expect(response).toRespondWithin(env.API_RESPONSE_BUDGET_MS);
    expect(response.body).toMatchSchema(bookingResponseSchema);
    const booking = bookingResponseSchema.parse(response.body).data;
    expect(booking).toMatchObject({ eventId: event.id, quantity: 3, status: 'confirmed' });
    expect(Number(booking.totalPrice)).toBe(250 * 3);
    expect(booking.bookingRef).toMatch(BOOKING_REF_PATTERN);
    expect(booking.bookingRef[0]).toBe(event.title[0]?.toUpperCase());
    expect((await eventService.get(event.id)).body.data.availableSeats).toBe(17);
  });

  test('booking can be read by id and by reference', async ({ bookingService, testData }) => {
    const { booking } = await testData.createEventWithBooking();

    const byId = (await bookingService.get(booking.id)).body.data;
    const byRef = (await bookingService.getByRef(booking.bookingRef)).body.data;

    expect(byId.id).toBe(booking.id);
    expect(byRef.id).toBe(booking.id);
  });

  test('GET /bookings filters by event', async ({ bookingService, testData }) => {
    const { event, booking } = await testData.createEventWithBooking();

    const response = await bookingService.list({ eventId: event.id });

    expect(response.body).toMatchSchema(bookingListResponseSchema);
    expect(response.body.data.map((b) => b.id)).toEqual([booking.id]);
  });

  test('DELETE /bookings/:id cancels and restores seats', async ({
    bookingService,
    eventService,
    testData,
  }) => {
    const { event, booking } = await testData.createEventWithBooking(
      anEvent().withSeats(10).build(),
      { quantity: 4 },
    );

    await bookingService.cancel(booking.id);

    expect((await eventService.get(event.id)).body.data.availableSeats).toBe(10);
    const lookup = await bookingService.get(booking.id).catch((e: unknown) => e);
    expect(lookup).toHaveProperty('response.status', 404);
  });

  test.describe('quantity boundaries', () => {
    const max = APP_RULES.maxTicketsPerBooking;
    const cases = [
      { quantity: 0, status: 400 },
      { quantity: 1, status: 201 },
      { quantity: max, status: 201 },
      { quantity: max + 1, status: 400 },
    ];
    for (const { quantity, status } of cases) {
      test(`quantity ${quantity} → ${status}`, async ({ api, testData }) => {
        const event = await testData.createEvent(anEvent().withSeats(50).build());

        const response = await api.post('bookings', {
          data: { ...buildBooking(event.id), quantity },
        });

        expect(response.status).toBe(status);
      });
    }
  });

  test('overbooking is refused with the seats left', async ({ api, testData }) => {
    const event = await testData.createEvent(anEvent().withSeats(3).build());

    const response = await api.post('bookings', { data: buildBooking(event.id, { quantity: 4 }) });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: 'Only 3 seat(s) available, but 4 requested' });
  });

  test('invalid customer details → 400 with field details', async ({ api, testData }) => {
    const event = await testData.createEvent();

    const response = await api.post('bookings', {
      data: {
        eventId: event.id,
        customerName: 'A',
        customerEmail: 'not-an-email',
        customerPhone: '123',
        quantity: 1,
      },
    });

    expect(response.status).toBe(400);
    expect(response.body).toMatchSchema(validationErrorResponseSchema);
    expect(validationErrorResponseSchema.parse(response.body).details.map((d) => d.field)).toEqual(
      expect.arrayContaining(['customerName', 'customerEmail', 'customerPhone']),
    );
  });

  test('booking a non-existent event → 404', async ({ api }) => {
    const response = await api.post('bookings', { data: buildBooking(2_000_000_000) });

    expect(response.status).toBe(404);
    expect(response.body).toMatchSchema(errorResponseSchema);
  });

  test('unknown reference → 404', async ({ api }) => {
    const response = await api.get('bookings/ref/Z-NOPE00');

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ error: 'Booking with reference "Z-NOPE00" not found' });
  });
});
