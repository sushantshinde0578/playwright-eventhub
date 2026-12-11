import {
  eventListResponseSchema,
  eventResponseSchema,
  messageResponseSchema,
  type CreateEventInput,
  type EventCategory,
} from '@/schemas';
import type { ApiClient } from '../ApiClient';

export interface EventQuery {
  category?: EventCategory;
  city?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export class EventService {
  constructor(private readonly api: ApiClient) {}

  list(query: EventQuery = {}) {
    return this.api.get('events', {
      params: { ...query },
      expectStatus: 200,
      schema: eventListResponseSchema,
    });
  }

  get(id: number) {
    return this.api.get(`events/${id}`, { expectStatus: 200, schema: eventResponseSchema });
  }

  create(input: CreateEventInput) {
    return this.api.post('events', { data: input, expectStatus: 201, schema: eventResponseSchema });
  }

  update(id: number, input: CreateEventInput) {
    return this.api.put(`events/${id}`, {
      data: input,
      expectStatus: 200,
      schema: eventResponseSchema,
    });
  }

  delete(id: number) {
    return this.api.delete(`events/${id}`, { expectStatus: 200, schema: messageResponseSchema });
  }

  /** Every event owned by the current user (static/shared events excluded). */
  async listOwned() {
    const { body } = await this.list({ limit: 100 });
    return body.data.filter((event) => !event.isStatic);
  }
}
