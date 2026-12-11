import { authResponseSchema, meResponseSchema, type Credentials } from '@/schemas';
import type { ApiClient } from '../ApiClient';

export class AuthService {
  constructor(private readonly api: ApiClient) {}

  login(credentials: Credentials) {
    return this.api.post('auth/login', {
      data: credentials,
      expectStatus: 200,
      schema: authResponseSchema,
    });
  }

  register(credentials: Credentials) {
    return this.api.post('auth/register', {
      data: credentials,
      expectStatus: 201,
      schema: authResponseSchema,
    });
  }

  me() {
    return this.api.get('auth/me', { expectStatus: 200, schema: meResponseSchema });
  }
}
