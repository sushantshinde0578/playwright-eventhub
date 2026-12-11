import { z } from 'zod';
import { isoDateTime } from './common';

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  timestamp: isoDateTime,
  dbStatus: z.literal('connected'),
});

/** Public feature flags; unknown future flags are allowed but must be booleans. */
export const configResponseSchema = z.record(z.string(), z.boolean());

export type HealthResponse = z.infer<typeof healthResponseSchema>;
