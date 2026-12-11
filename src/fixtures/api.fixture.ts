import fs from 'node:fs';
import { test as base, type APIRequestContext } from '@playwright/test';
import {
  ApiClient,
  AuthService,
  BookingService,
  createApiContext,
  EventService,
  SystemService,
} from '@/api';
import { storageStatePath, tokenFrom, workerCredentials, type StorageState } from '@/auth/accounts';
import { ROLES } from '@/auth/roles';
import type { Credentials } from '@/schemas';

export interface WorkerAccount {
  readonly credentials: Credentials;
  readonly storageStatePath: string;
  readonly token: string;
}

export interface ApiWorkerFixtures {
  /** This worker's private sandbox account, prepared by the setup project. */
  workerAccount: WorkerAccount;
  apiContext: APIRequestContext;
  /** ApiClient authenticated as the worker account. */
  api: ApiClient;
  /** ApiClient without credentials — for auth/negative tests. */
  anonymousApi: ApiClient;
}

export interface ApiTestFixtures {
  authService: AuthService;
  eventService: EventService;
  bookingService: BookingService;
  systemService: SystemService;
}

export const test = base.extend<ApiTestFixtures, ApiWorkerFixtures>({
  workerAccount: [
    async ({}, use, workerInfo) => {
      const slot = {
        role: 'user' as const,
        parallelIndex: workerInfo.parallelIndex,
        shardIndex: workerInfo.config.shard?.current ?? 1,
      };
      const file = storageStatePath(slot);
      if (!fs.existsSync(file)) {
        throw new Error(`Missing ${file}. Run through a project that depends on "setup".`);
      }
      const state = JSON.parse(fs.readFileSync(file, 'utf8')) as StorageState;
      await use({
        credentials: workerCredentials(ROLES.user(), slot),
        storageStatePath: file,
        token: tokenFrom(state),
      });
    },
    { scope: 'worker' },
  ],

  apiContext: [
    async ({}, use) => {
      const context = await createApiContext();
      await use(context);
      await context.dispose();
    },
    { scope: 'worker' },
  ],

  api: [
    async ({ apiContext, workerAccount }, use) => {
      await use(new ApiClient(apiContext, workerAccount.token));
    },
    { scope: 'worker' },
  ],

  anonymousApi: [
    async ({ apiContext }, use) => {
      await use(new ApiClient(apiContext));
    },
    { scope: 'worker' },
  ],

  // Every browser test starts signed in as its worker account unless it overrides
  // storageState (e.g. `test.use({ storageState: EMPTY_STORAGE_STATE })`).
  storageState: async ({ workerAccount }, use) => {
    await use(workerAccount.storageStatePath);
  },

  authService: async ({ api }, use) => use(new AuthService(api)),
  eventService: async ({ api }, use) => use(new EventService(api)),
  bookingService: async ({ api }, use) => use(new BookingService(api)),
  systemService: async ({ anonymousApi }, use) => use(new SystemService(anonymousApi)),
});
