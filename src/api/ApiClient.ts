import type { APIRequestContext } from '@playwright/test';
import { z } from 'zod';
import { createLogger } from '@/utils/logger';
import { ApiContractError, ApiError } from './ApiError';
import type { ApiResponse, BodyOf, HttpMethod, RequestOptions } from './types';

const log = createLogger('api');

/**
 * Thin wrapper over Playwright's APIRequestContext that adds:
 *  - bearer auth (immutable: `withToken` returns a new client)
 *  - timing, request/response logging with secrets redacted
 *  - optional status expectation and zod contract validation
 *  - one error format for every failure (ApiError / ApiContractError)
 *
 * The underlying context must be created with `baseURL` ending in "/" and paths
 * are passed without a leading slash, so "/api" in the base URL is preserved.
 */
export class ApiClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly token?: string,
  ) {}

  withToken(token: string | undefined): ApiClient {
    return new ApiClient(this.request, token);
  }

  get isAuthenticated(): boolean {
    return this.token !== undefined;
  }

  get<S extends z.ZodType | undefined = undefined>(path: string, options?: RequestOptions<S>) {
    return this.send('GET', path, options);
  }

  post<S extends z.ZodType | undefined = undefined>(path: string, options?: RequestOptions<S>) {
    return this.send('POST', path, options);
  }

  put<S extends z.ZodType | undefined = undefined>(path: string, options?: RequestOptions<S>) {
    return this.send('PUT', path, options);
  }

  delete<S extends z.ZodType | undefined = undefined>(path: string, options?: RequestOptions<S>) {
    return this.send('DELETE', path, options);
  }

  async send<S extends z.ZodType | undefined = undefined>(
    method: HttpMethod,
    path: string,
    options: RequestOptions<S> = {},
  ): Promise<ApiResponse<BodyOf<S>>> {
    const relativePath = path.replace(/^\/+/, '');
    const headers: Record<string, string> = { Accept: 'application/json', ...options.headers };
    if (this.token !== undefined && headers.Authorization === undefined) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    const started = performance.now();
    const response = await this.request.fetch(relativePath, {
      method,
      headers,
      params: options.params,
      data: options.data,
      failOnStatusCode: false,
    });
    const durationMs = Math.round(performance.now() - started);

    const responseHeaders = response.headers();
    const isJson = (responseHeaders['content-type'] ?? '').includes('application/json');
    const raw: unknown = isJson ? await response.json() : await response.text();

    const result: ApiResponse<unknown> = {
      method,
      url: response.url(),
      status: response.status(),
      headers: responseHeaders,
      body: raw,
      durationMs,
    };
    log.debug(`${method} /${relativePath} → ${result.status} (${durationMs}ms)`, {
      params: options.params,
      data: options.data,
    });

    if (options.expectStatus !== undefined) {
      const expected = ([] as number[]).concat(options.expectStatus);
      if (!expected.includes(result.status)) throw new ApiError(result, expected);
    }

    if (options.schema) {
      const parsed = options.schema.safeParse(raw);
      if (!parsed.success) throw new ApiContractError(result, z.prettifyError(parsed.error));
      return { ...result, body: parsed.data as BodyOf<S> };
    }
    return result as ApiResponse<BodyOf<S>>;
  }
}
