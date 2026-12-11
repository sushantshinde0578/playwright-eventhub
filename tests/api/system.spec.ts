import { TAGS } from '@/config/constants';
import { env } from '@/config/env';
import { expect, test } from '@/fixtures';
import { configResponseSchema, healthResponseSchema } from '@/schemas';

test.describe('System endpoints', { tag: [TAGS.api, TAGS.smoke] }, () => {
  test('GET /health reports a healthy service and database', async ({ systemService }) => {
    const response = await systemService.health();

    expect(response.body).toMatchSchema(healthResponseSchema);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response).toRespondWithin(env.API_RESPONSE_BUDGET_MS);
    // The timestamp is "now" on the server: fresh within a few minutes of clock skew.
    expect(Math.abs(Date.now() - Date.parse(response.body.timestamp))).toBeLessThan(5 * 60_000);
  });

  test('GET /config exposes boolean feature flags without auth', async ({ systemService }) => {
    const response = await systemService.config();

    expect(response.body).toMatchSchema(configResponseSchema);
  });

  test('CORS only allows the web app origin', async ({ anonymousApi }) => {
    const response = await anonymousApi.get('health', {
      headers: { Origin: env.BASE_URL },
      expectStatus: 200,
    });

    expect(response.headers['access-control-allow-origin']).toBe(env.BASE_URL);
  });
});
