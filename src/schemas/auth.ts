import { z } from 'zod';

const jwt = z.string().regex(/^[\w-]+\.[\w-]+\.[\w-]+$/, 'expected a JWT');

export const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export const authResponseSchema = z.object({
  success: z.literal(true),
  token: jwt,
  user: z.object({ id: z.number().int().positive(), email: z.email() }),
});

export const meResponseSchema = z.object({
  success: z.literal(true),
  user: z.object({
    userId: z.number().int().positive(),
    email: z.email(),
    iat: z.number().int(),
    exp: z.number().int(),
  }),
});

export type Credentials = z.infer<typeof credentialsSchema>;
export type AuthResponse = z.infer<typeof authResponseSchema>;
export type MeResponse = z.infer<typeof meResponseSchema>;
