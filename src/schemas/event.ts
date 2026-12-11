import { z } from 'zod';
import { decimalString, envelope, isoDateTime, paginated } from './common';

export const EVENT_CATEGORIES = [
  'Conference',
  'Concert',
  'Sports',
  'Workshop',
  'Festival',
] as const;
export const eventCategorySchema = z.enum(EVENT_CATEGORIES);

/** Request body for POST/PUT /events (mirrors CreateEventInput in the OpenAPI spec). */
export const createEventInputSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  category: eventCategorySchema,
  venue: z.string().min(1),
  city: z.string().min(1),
  eventDate: isoDateTime,
  price: z.number().nonnegative(),
  totalSeats: z.number().int().positive(),
  imageUrl: z.url().optional(),
});

export const eventSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().min(1),
  description: z.string().nullable(),
  category: eventCategorySchema,
  venue: z.string(),
  city: z.string(),
  eventDate: isoDateTime,
  price: decimalString,
  totalSeats: z.number().int().positive(),
  availableSeats: z.number().int().nonnegative(),
  imageUrl: z.string().nullable(),
  /** Undocumented: true for the shared, read-only "featured" events. */
  isStatic: z.boolean(),
  /** Undocumented: owner of the event; null for static events. */
  userId: z.number().int().nullable(),
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
});

export const eventResponseSchema = envelope(eventSchema);
export const eventListResponseSchema = paginated(eventSchema);

export type EventCategory = z.infer<typeof eventCategorySchema>;
export type CreateEventInput = z.infer<typeof createEventInputSchema>;
export type Event = z.infer<typeof eventSchema>;
