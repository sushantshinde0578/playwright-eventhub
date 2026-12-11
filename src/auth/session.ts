import type { APIRequestContext } from '@playwright/test';
import { ApiClient, ApiError, AuthService, BookingService, EventService } from '@/api';
import type { Credentials } from '@/schemas';
import { createLogger } from '@/utils/logger';
import { retry } from '@/utils/retry';

const log = createLogger('auth');

/** Log in; if the account does not exist yet, register it first. Returns a JWT. */
export async function ensureAccount(request: APIRequestContext, credentials: Credentials) {
  const auth = new AuthService(new ApiClient(request));
  try {
    return (await auth.login(credentials)).body.token;
  } catch (error) {
    // The API answers 400 "Invalid email or password" for unknown accounts (the spec says 404).
    if (!(error instanceof ApiError) || ![400, 404].includes(error.response.status)) throw error;
    log.info(`Registering account ${credentials.email}`);
    try {
      return (await auth.register(credentials)).body.token;
    } catch (registerError) {
      // Another worker registered the same account in the meantime: just log in.
      if (!isAlreadyRegistered(registerError)) throw registerError;
      return (await auth.login(credentials)).body.token;
    }
  }
}

function isAlreadyRegistered(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.response.status === 400 &&
    JSON.stringify(error.response.body).includes('already registered')
  );
}

export async function loginOrExplain(request: APIRequestContext, credentials: Credentials) {
  const auth = new AuthService(new ApiClient(request));
  try {
    return (await auth.login(credentials)).body.token;
  } catch (error) {
    if (error instanceof ApiError && error.response.status < 500) {
      throw new Error(
        `Cannot sign in as USER_EMAIL="${credentials.email}" (HTTP ${error.response.status}). ` +
          'Check USER_EMAIL / USER_PASSWORD, or register the account at /register first.',
        { cause: error },
      );
    }
    throw error;
  }
}

/** Delete everything the account owns so each run starts from a known-clean sandbox. */
export async function resetSandbox(request: APIRequestContext, token: string): Promise<void> {
  const api = new ApiClient(request, token);
  const events = new EventService(api);
  const bookings = new BookingService(api);

  const ownEvents = await events.listOwned();
  // Deleting an event cascades to its bookings.
  await Promise.all(
    ownEvents.map((event) =>
      retry(() => events.delete(event.id), { label: `delete event ${event.id}` }),
    ),
  );
  const { body } = await bookings.list({ limit: 100 });
  await Promise.all(body.data.map((booking) => bookings.cancel(booking.id)));
  if (ownEvents.length || body.data.length) {
    log.info(`Sandbox reset: removed ${ownEvents.length} events, ${body.data.length} bookings`);
  }
}
