import { z } from 'zod';

/**
 * SPEC DRIFT: the OpenAPI document types money fields (`price`, `totalPrice`) as
 * numbers, but the live API serialises them as decimal strings ("1500").
 * Schemas follow the real wire format; tests assert the documented drift.
 */
export const decimalString = z
  .string()
  .regex(/^\d+(\.\d+)?$/, 'expected a non-negative decimal string');

export const isoDateTime = z.iso.datetime({ offset: true });

export const paginationSchema = z.object({
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  totalPages: z.number().int().nonnegative(),
});

export const errorResponseSchema = z.object({
  success: z.literal(false),
  error: z.string().min(1),
  details: z.array(z.object({ field: z.string(), message: z.string() })).optional(),
});

export const validationErrorResponseSchema = errorResponseSchema.extend({
  error: z.literal('Validation failed'),
  details: z.array(z.object({ field: z.string(), message: z.string() })).min(1),
});

export const messageResponseSchema = z.object({
  success: z.literal(true),
  message: z.string().min(1),
});

export function envelope<T extends z.ZodType>(data: T) {
  return z.object({ success: z.literal(true), data, message: z.string().optional() });
}

export function paginated<T extends z.ZodType>(item: T) {
  return z.object({ success: z.literal(true), data: z.array(item), pagination: paginationSchema });
}

export type ErrorResponse = z.infer<typeof errorResponseSchema>;
export type ValidationErrorResponse = z.infer<typeof validationErrorResponseSchema>;
