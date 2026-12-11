import path from 'node:path';
import { AUTH } from '@/config/constants';
import { env } from '@/config/env';
import type { Credentials } from '@/schemas';
import type { Role } from './roles';

/**
 * Why one account per worker?
 * Every EventHub account is a private sandbox capped at 6 events (the oldest is
 * silently replaced). Parallel workers sharing one account would evict each
 * other's data, so each worker gets its own account, derived from the base
 * credentials with a plus-alias: me@example.com → me+locals1w0@example.com.
 *
 * The alias includes ACCOUNT_NAMESPACE and the shard number, so concurrent shards
 * never share an account, and the same accounts are reused run after run.
 */
export interface WorkerSlot {
  readonly role: Role;
  readonly parallelIndex: number;
  readonly shardIndex: number;
}

/**
 * Plus-alias of the base account: me@example.com + "x" → me+x@example.com.
 * The suite never writes to the base account itself — it may be a person's real one.
 */
export function aliasCredentials(base: Credentials, alias: string): Credentials {
  const [local, domain] = base.email.split('@');
  return { email: `${local}+${alias}@${domain}`, password: base.password };
}

export function workerCredentials(base: Credentials, slot: WorkerSlot): Credentials {
  return aliasCredentials(
    base,
    `${env.ACCOUNT_NAMESPACE}s${slot.shardIndex}w${slot.parallelIndex}`,
  );
}

/** A second, separate account used as "another user" in cross-account tests. */
export function ownerCredentials(base: Credentials): Credentials {
  return aliasCredentials(base, `${env.ACCOUNT_NAMESPACE}owner`);
}

export function storageStatePath(slot: WorkerSlot): string {
  return path.join(AUTH.storageDir, `${slot.role}.s${slot.shardIndex}.w${slot.parallelIndex}.json`);
}

export interface StorageState {
  cookies: never[];
  origins: { origin: string; localStorage: { name: string; value: string }[] }[];
}

/** Playwright storageState that signs the SPA in: it reads the JWT from localStorage. */
export function storageStateFor(token: string): StorageState {
  return {
    cookies: [],
    origins: [
      {
        origin: new URL(env.BASE_URL).origin,
        localStorage: [{ name: AUTH.tokenStorageKey, value: token }],
      },
    ],
  };
}

export function tokenFrom(state: StorageState): string {
  const token = state.origins[0]?.localStorage.find((e) => e.name === AUTH.tokenStorageKey)?.value;
  if (!token) throw new Error('Storage state has no auth token — re-run the "setup" project.');
  return token;
}

export const EMPTY_STORAGE_STATE: StorageState = { cookies: [], origins: [] };
