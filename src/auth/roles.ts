import { env } from '@/config/env';
import type { Credentials } from '@/schemas';

/**
 * Roles known to the suite. EventHub has a single "user" role; to add another
 * (e.g. "admin"), add its credentials to env.ts and an entry here — the setup
 * project and the `storageState` fixture pick roles up from this map.
 */
export const ROLES = {
  user: (): Credentials => ({ email: env.USER_EMAIL, password: env.USER_PASSWORD }),
} as const;

export type Role = keyof typeof ROLES;
