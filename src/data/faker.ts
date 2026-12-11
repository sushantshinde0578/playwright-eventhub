import { randomUUID } from 'node:crypto';
import { en, Faker } from '@faker-js/faker';

/**
 * Factories take an optional Faker instance. Default: a fresh random one.
 * Pass `seededFaker(n)` when a test must be reproducible — the same seed yields
 * the same names, prices and dates on every run.
 */
export function seededFaker(seed: number): Faker {
  const faker = new Faker({ locale: [en] });
  faker.seed(seed);
  return faker;
}

export const randomFaker = (): Faker => new Faker({ locale: [en] });

/** Short collision-proof token (independent of faker seeding) for server-unique values. */
export function uniqueId(length = 8): string {
  return randomUUID().replace(/-/g, '').slice(0, length).toUpperCase();
}

/** Prefix that marks data created by this suite, so leftovers are easy to spot and purge. */
export const TEST_DATA_PREFIX = 'PW';
