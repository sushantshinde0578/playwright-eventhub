import { TAGS } from '@/config/constants';
import { anEvent, buildBooking } from '@/data';
import { expect, test } from '@/fixtures';
import { errorResponseSchema, type Event } from '@/schemas';
import { ApiClient, createApiContext, EventService } from '@/api';
import { ownerCredentials } from '@/auth/accounts';
import { ROLES } from '@/auth/roles';
import { ensureAccount } from '@/auth/session';

const PROTECTED_ENDPOINTS = [
  { method: 'GET', path: 'auth/me' },
  { method: 'GET', path: 'events' },
  { method: 'POST', path: 'events' },
  { method: 'GET', path: 'events/1' },
  { method: 'PUT', path: 'events/1' },
  { method: 'DELETE', path: 'events/1' },
  { method: 'GET', path: 'bookings' },
  { method: 'POST', path: 'bookings' },
  { method: 'GET', path: 'bookings/1' },
  { method: 'DELETE', path: 'bookings/1' },
] as const;

const BAD_CREDENTIALS: { name: string; headers: Record<string, string> }[] = [
  { name: 'no Authorization header', headers: {} },
  { name: 'a malformed header', headers: { Authorization: 'Token abc' } },
  { name: 'a forged JWT', headers: { Authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.e30.forged' } },
];

test.describe('API authorization', { tag: [TAGS.api, TAGS.security, TAGS.regression] }, () => {
  for (const { method, path } of PROTECTED_ENDPOINTS) {
    for (const { name, headers } of BAD_CREDENTIALS) {
      test(`${method} /${path} with ${name} → 401`, async ({ anonymousApi }) => {
        const response = await anonymousApi.send(method, path, { headers, data: {} });

        expect(response.status).toBe(401);
        expect(response.body).toMatchSchema(errorResponseSchema);
      });
    }
  }

  test.describe('cross-account isolation', () => {
    /**
     * EventHub enforces ownership by hiding resources (404) rather than 403, so a
     * caller cannot even confirm that an id exists. The owner is a dedicated alias
     * account (never the real USER_EMAIL account); the caller is this worker's sandbox.
     */
    const isolationTest = test.extend<{ foreignEvent: Event; ownerEvents: EventService }>({
      ownerEvents: async ({}, use) => {
        const context = await createApiContext();
        const token = await ensureAccount(context, ownerCredentials(ROLES.user()));
        await use(new EventService(new ApiClient(context, token)));
        await context.dispose();
      },
      foreignEvent: async ({ ownerEvents }, use) => {
        const { body } = await ownerEvents.create(anEvent().build());
        await use(body.data);
        await ownerEvents.delete(body.data.id);
      },
    });

    for (const method of ['GET', 'PUT', 'DELETE'] as const) {
      isolationTest(`${method} on another user's event → 404`, async ({ api, foreignEvent }) => {
        const response = await api.send(method, `events/${foreignEvent.id}`, {
          data: anEvent().build(),
        });

        expect(response.status).toBe(404);
        expect(response.body).toMatchSchema(errorResponseSchema);
      });
    }

    isolationTest("booking another user's event → 404", async ({ api, foreignEvent }) => {
      const response = await api.post('bookings', { data: buildBooking(foreignEvent.id) });

      expect(response.status).toBe(404);
    });

    isolationTest(
      "the owner's event survives a foreign DELETE",
      async ({ api, foreignEvent, ownerEvents }) => {
        await api.delete(`events/${foreignEvent.id}`);

        const { body } = await ownerEvents.get(foreignEvent.id);
        expect(body.data.title).toBe(foreignEvent.title);
      },
    );
  });
});
