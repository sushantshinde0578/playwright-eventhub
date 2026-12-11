import { TAGS } from '@/config/constants';
import { env } from '@/config/env';
import { buildNewUser } from '@/data';
import { expect, test } from '@/fixtures';
import {
  authResponseSchema,
  errorResponseSchema,
  meResponseSchema,
  validationErrorResponseSchema,
} from '@/schemas';

test.describe('Auth API', { tag: [TAGS.api, TAGS.regression] }, () => {
  test('POST /auth/login returns a JWT for valid credentials', async ({
    anonymousApi,
    workerAccount,
  }) => {
    const response = await anonymousApi.post('auth/login', { data: workerAccount.credentials });

    expect(response.status).toBe(200);
    expect(response.body).toMatchSchema(authResponseSchema);
    expect(response).toRespondWithin(env.API_RESPONSE_BUDGET_MS);
  });

  test('GET /auth/me returns the identity behind the token', async ({
    authService,
    workerAccount,
  }) => {
    const { body } = await authService.me();

    expect(body).toMatchSchema(meResponseSchema);
    expect(body.user.email).toBe(workerAccount.credentials.email);
    expect(body.user.exp).toBeGreaterThan(Math.floor(Date.now() / 1000));
  });

  test('wrong password is rejected with 400', async ({ anonymousApi, workerAccount }) => {
    const response = await anonymousApi.post('auth/login', {
      data: { ...workerAccount.credentials, password: 'Wrong-Password1!' },
    });

    expect(response.status).toBe(400);
    expect(response.body).toMatchSchema(errorResponseSchema);
    expect(response.body).toMatchObject({ error: 'Invalid email or password' });
  });

  test('unknown email is rejected without revealing whether it exists', async ({
    anonymousApi,
  }) => {
    test.info().annotations.push({
      type: 'spec-drift',
      description:
        'OpenAPI documents 404 for unknown accounts; the API returns 400 (safer: no user enumeration).',
    });

    const response = await anonymousApi.post('auth/login', { data: buildNewUser() });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: 'Invalid email or password' });
  });

  const invalidPayloads = [
    { name: 'empty body', data: {}, fields: ['email', 'password'] },
    { name: 'malformed email', data: { email: 'nope', password: 'secret123' }, fields: ['email'] },
    {
      name: 'short password',
      data: { email: 'a@example.com', password: '123' },
      fields: ['password'],
    },
  ];
  for (const { name, data, fields } of invalidPayloads) {
    test(`POST /auth/register rejects ${name} with field details`, async ({ anonymousApi }) => {
      const response = await anonymousApi.post('auth/register', { data });

      expect(response.status).toBe(400);
      expect(response.body).toMatchSchema(validationErrorResponseSchema);
      const reported = validationErrorResponseSchema
        .parse(response.body)
        .details.map((d) => d.field);
      expect(reported).toEqual(expect.arrayContaining(fields));
    });
  }

  test('registering an existing email is rejected', async ({ anonymousApi, workerAccount }) => {
    const response = await anonymousApi.post('auth/register', { data: workerAccount.credentials });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ success: false, error: 'Email already registered' });
  });
});
