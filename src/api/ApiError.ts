import type { ApiResponse } from './types';

/** Thrown when a response has an unexpected status. Message format is identical for every call. */
export class ApiError extends Error {
  override readonly name = 'ApiError';
  constructor(
    readonly response: ApiResponse<unknown>,
    expected: readonly number[],
  ) {
    super(
      `${response.method} ${response.url} → ${response.status} (expected ${expected.join(' | ')}) ` +
        `in ${response.durationMs}ms\n${preview(response.body)}`,
    );
  }
}

/** Thrown when a response body does not match its zod contract. */
export class ApiContractError extends Error {
  override readonly name = 'ApiContractError';
  constructor(
    readonly response: ApiResponse<unknown>,
    issues: string,
  ) {
    super(
      `${response.method} ${response.url} → ${response.status} violates its schema:\n${issues}`,
    );
  }
}

function preview(body: unknown): string {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return text.length > 1_000 ? `${text.slice(0, 1_000)}…` : text;
}
