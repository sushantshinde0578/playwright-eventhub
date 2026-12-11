import type { z } from 'zod';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiResponse<T> {
  readonly method: HttpMethod;
  readonly url: string;
  readonly status: number;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: T;
  readonly durationMs: number;
}

export interface RequestOptions<S extends z.ZodType | undefined = undefined> {
  params?: Record<string, string | number | boolean>;
  data?: unknown;
  headers?: Record<string, string>;
  /** Fail fast with ApiError unless the status is one of these. Omit for negative tests. */
  expectStatus?: number | readonly number[];
  /** Validate (and type) the body against this schema. */
  schema?: S;
}

export type BodyOf<S> = S extends z.ZodType ? z.infer<S> : unknown;
