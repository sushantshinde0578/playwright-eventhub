import { z } from 'zod';
import { decimalString, envelope, isoDateTime, paginated } from './common';
import { eventSchema } from './event';

/**
 * SPEC DRIFT: the spec documents references as "EVT-XXXXXX"; the live API uses
 * the first character of the event title as prefix, e.g. "W-7KQ2ZD".
 */
export const BOOKING_REF_PATTERN = /^[A-Z0-9]-[A-Z0-9]{6}$/;

export const createBookingInputSchema = z.object({
  eventId: z.number().int().positive(),
  customerName: z.string().min(2),
  customerEmail: z.email(),
  customerPhone: z.string().min(10),
  quantity: z.number().int().min(1).max(10),
});

export const bookingSchema = z.object({
  id: z.number().int().positive(),
  eventId: z.number().int().positive(),
  userId: z.number().int().positive(),
  customerName: z.string(),
  customerEmail: z.email(),
  customerPhone: z.string(),
  quantity: z.number().int().positive(),
  totalPrice: decimalString,
  status: z.enum(['confirmed', 'cancelled']),
  bookingRef: z.string().regex(BOOKING_REF_PATTERN),
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
  event: eventSchema,
});

export const bookingResponseSchema = envelope(bookingSchema);
export const bookingListResponseSchema = paginated(bookingSchema);

export type CreateBookingInput = z.infer<typeof createBookingInputSchema>;
export type Booking = z.infer<typeof bookingSchema>;
