import { TAGS } from '@/config/constants';
import { env } from '@/config/env';
import { anEvent, EventBuilder, seededFaker } from '@/data';
import { expect, test } from '@/fixtures';
import {
  errorResponseSchema,
  eventListResponseSchema,
  eventResponseSchema,
  validationErrorResponseSchema,
} from '@/schemas';

test.describe('Events API', { tag: [TAGS.api, TAGS.regression] }, () => {
  test.describe('contract', () => {
    test('POST /events creates an event matching the contract', async ({ api, testData }) => {
      const input = anEvent().build();
      testData.trackEventByTitle(input.title);

      const response = await api.post('events', { data: input });

      expect(response.status).toBe(201);
      expect(response.headers['content-type']).toContain('application/json');
      expect(response).toRespondWithin(env.API_RESPONSE_BUDGET_MS);
      expect(response.body).toMatchSchema(eventResponseSchema);
      const event = eventResponseSchema.parse(response.body).data;
      expect(event).toMatchObject({
        title: input.title,
        category: input.category,
        city: input.city,
        totalSeats: input.totalSeats,
        availableSeats: input.totalSeats,
        isStatic: false,
      });
    });

    test('money is serialised as a decimal string (documented spec drift)', async ({
      testData,
    }) => {
      test.info().annotations.push({
        type: 'spec-drift',
        description:
          'OpenAPI types Event.price as number; the API returns a string such as "1500".',
      });

      const event = await testData.createEvent(anEvent().withPrice(1500).build());

      expect(event.price).toBe('1500');
    });

    test('GET /events returns a paginated list', async ({ api }) => {
      const response = await api.get('events', { params: { page: 1, limit: 5 } });

      expect(response.status).toBe(200);
      expect(response.body).toMatchSchema(eventListResponseSchema);
      const { data, pagination } = eventListResponseSchema.parse(response.body);
      expect(data.length).toBeLessThanOrEqual(5);
      expect(pagination).toMatchObject({ page: 1, limit: 5 });
      expect(pagination.totalPages).toBe(Math.ceil(pagination.total / 5));
    });
  });

  test.describe('behaviour', () => {
    test('full lifecycle: create → read → update → delete', async ({ eventService }) => {
      const created = (await eventService.create(anEvent().build())).body.data;

      const read = (await eventService.get(created.id)).body.data;
      expect(read).toEqual(created);

      const changes = new EventBuilder().withTitle(`${created.title} v2`).withSeats(77).build();
      const updated = (await eventService.update(created.id, changes)).body.data;
      expect(updated).toMatchObject({ id: created.id, title: changes.title, totalSeats: 77 });

      await eventService.delete(created.id);
      const afterDelete = await eventService.get(created.id).catch((e: unknown) => e);
      expect(afterDelete).toHaveProperty('response.status', 404);
    });

    test('filters by category and free-text search', async ({ eventService, testData }) => {
      const event = await testData.createEvent(anEvent().inCategory('Festival').build());

      const { body } = await eventService.list({ category: 'Festival', search: event.title });

      expect(body.data.map((e) => e.id)).toEqual([event.id]);
      expect(body.data.every((e) => e.category === 'Festival')).toBe(true);
    });

    test('unknown category returns an empty page, not an error', async ({ eventService }) => {
      const { body } = await eventService.list({ category: 'Unknown' as never });

      expect(body.data).toEqual([]);
      expect(body.pagination.total).toBe(0);
    });

    test('seeded factory data is reproducible', () => {
      const first = new EventBuilder(seededFaker(42)).build();
      const second = new EventBuilder(seededFaker(42)).build();

      // Title carries a random unique suffix; everything else follows the seed.
      expect({ ...first, title: '', eventDate: '' }).toEqual({
        ...second,
        title: '',
        eventDate: '',
      });
    });
  });

  test.describe('negative', () => {
    test('missing required fields → 400 with one detail per field', async ({ api }) => {
      const response = await api.post('events', { data: {} });

      expect(response.status).toBe(400);
      expect(response.body).toMatchSchema(validationErrorResponseSchema);
      const fields = new Set(
        validationErrorResponseSchema.parse(response.body).details.map((d) => d.field),
      );
      expect([...fields].sort()).toEqual(
        ['category', 'city', 'eventDate', 'price', 'title', 'totalSeats', 'venue'].sort(),
      );
    });

    const invalidValues = [
      { field: 'price', value: -1, message: 'Price must be a non-negative number' },
      { field: 'totalSeats', value: 0, message: 'Total seats must be a positive integer' },
      {
        field: 'eventDate',
        value: 'next friday',
        message: 'Event date must be a valid ISO 8601 date',
      },
    ];
    for (const { field, value, message } of invalidValues) {
      test(`${field} = ${JSON.stringify(value)} → 400`, async ({ api }) => {
        const response = await api.post('events', {
          data: { ...anEvent().build(), [field]: value },
        });

        expect(response.status).toBe(400);
        expect(response.body).toMatchObject({ details: [{ field, message }] });
      });
    }

    test('unknown id → 404', async ({ api }) => {
      const response = await api.get('events/2000000000');

      expect(response.status).toBe(404);
      expect(response.body).toMatchSchema(errorResponseSchema);
    });

    test('non-numeric id is a client error', async ({ api }) => {
      test.fail(true, 'Known defect: GET /events/abc returns 500 instead of 400/404');

      const response = await api.get('events/abc');

      expect([400, 404]).toContain(response.status);
    });
  });
});
