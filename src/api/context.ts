import { request, type APIRequestContext } from '@playwright/test';
import { TIMEOUTS } from '@/config/constants';
import { env } from '@/config/env';

/**
 * APIRequestContext rooted at the API base URL. The trailing slash matters:
 * relative paths ("events") then resolve to ".../api/events" instead of dropping "/api".
 */
export function createApiContext(): Promise<APIRequestContext> {
  return request.newContext({
    baseURL: `${env.API_BASE_URL}/`,
    timeout: TIMEOUTS.api,
    extraHTTPHeaders: { 'Content-Type': 'application/json' },
  });
}
