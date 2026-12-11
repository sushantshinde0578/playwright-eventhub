import { configResponseSchema, healthResponseSchema } from '@/schemas';
import type { ApiClient } from '../ApiClient';

export class SystemService {
  constructor(private readonly api: ApiClient) {}

  health() {
    return this.api.get('health', { expectStatus: 200, schema: healthResponseSchema });
  }

  config() {
    return this.api.get('config', { expectStatus: 200, schema: configResponseSchema });
  }
}
