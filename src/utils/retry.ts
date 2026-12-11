import { createLogger } from './logger';

const log = createLogger('retry');

export interface RetryOptions {
  attempts?: number;
  initialDelayMs?: number;
  factor?: number;
  /** Return false to stop retrying (e.g. for 4xx client errors). */
  retryIf?: (error: unknown) => boolean;
  label?: string;
}

/**
 * Exponential-backoff retry for *infrastructure* calls such as test-data seeding
 * against a shared remote API. Never wrap assertions with it — use expect.poll /
 * toPass for that, and fix flaky product behaviour instead of retrying it away.
 */
export async function retry<T>(
  operation: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const {
    attempts = 3,
    initialDelayMs = 500,
    factor = 2,
    retryIf = () => true,
    label = 'operation',
  } = options;
  let delay = initialDelayMs;
  for (let attempt = 1; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (attempt >= attempts || !retryIf(error)) throw error;
      log.warn(`${label} failed (attempt ${attempt}/${attempts}), retrying in ${delay}ms`, {
        error: error instanceof Error ? error.message : String(error),
      });
      await new Promise((resolve) => setTimeout(resolve, delay));
      delay *= factor;
    }
  }
}
