import {
  bookingListResponseSchema,
  bookingResponseSchema,
  messageResponseSchema,
  type CreateBookingInput,
} from '@/schemas';
import type { ApiClient } from '../ApiClient';

export interface BookingQuery {
  eventId?: number;
  status?: 'confirmed' | 'cancelled';
  page?: number;
  limit?: number;
}

export class BookingService {
  constructor(private readonly api: ApiClient) {}

  list(query: BookingQuery = {}) {
    return this.api.get('bookings', {
      params: { ...query },
      expectStatus: 200,
      schema: bookingListResponseSchema,
    });
  }

  get(id: number) {
    return this.api.get(`bookings/${id}`, { expectStatus: 200, schema: bookingResponseSchema });
  }

  getByRef(ref: string) {
    return this.api.get(`bookings/ref/${encodeURIComponent(ref)}`, {
      expectStatus: 200,
      schema: bookingResponseSchema,
    });
  }

  create(input: CreateBookingInput) {
    return this.api.post('bookings', {
      data: input,
      expectStatus: 201,
      schema: bookingResponseSchema,
    });
  }

  cancel(id: number) {
    return this.api.delete(`bookings/${id}`, { expectStatus: 200, schema: messageResponseSchema });
  }
}
