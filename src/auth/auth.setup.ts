import fs from 'node:fs/promises';
import path from 'node:path';
import { test as setup } from '@playwright/test';
import { createApiContext } from '@/api';
import { TIMEOUTS } from '@/config/constants';
import { env } from '@/config/env';
import { storageStateFor, storageStatePath, workerCredentials, type WorkerSlot } from './accounts';
import { ROLES, type Role } from './roles';
import { ensureAccount, loginOrExplain, resetSandbox } from './session';

/**
 * Runs once before every browser/API project:
 *  1. verifies the base credentials (fails fast with a clear message),
 *  2. provisions one sandbox account per worker slot of this shard,
 *  3. wipes leftovers in each sandbox and saves a storageState file per slot.
 * Tests then reuse those files — nobody logs in through the UI per test.
 */
setup.describe.configure({ timeout: TIMEOUTS.setup });

for (const role of Object.keys(ROLES) as Role[]) {
  setup(`authenticate "${role}" worker accounts`, async ({}, testInfo) => {
    const request = await createApiContext();
    const base = ROLES[role]();

    await setup.step(`verify base credentials for ${base.email}`, () =>
      loginOrExplain(request, base),
    );

    const shardIndex = testInfo.config.shard?.current ?? 1;
    const slots: WorkerSlot[] = Array.from({ length: testInfo.config.workers }, (_, i) => ({
      role,
      parallelIndex: i,
      shardIndex,
    }));

    await Promise.all(
      slots.map((slot) =>
        setup.step(`prepare worker ${slot.parallelIndex} (shard ${shardIndex})`, async () => {
          const token = await ensureAccount(request, workerCredentials(base, slot));
          await resetSandbox(request, token);
          const file = storageStatePath(slot);
          await fs.mkdir(path.dirname(file), { recursive: true });
          await fs.writeFile(file, JSON.stringify(storageStateFor(token), null, 2));
        }),
      ),
    );
    testInfo.annotations.push({
      type: 'accounts',
      description: `${slots.length} worker account(s) ready for ENV=${env.ENV}`,
    });
    await request.dispose();
  });
}
