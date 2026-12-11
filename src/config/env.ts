import { config as loadDotenv } from 'dotenv';
import { z } from 'zod';
import { ENVIRONMENT_PRESETS, ENVIRONMENTS, type EnvironmentName } from './environments';

/**
 * Single source of truth for runtime configuration.
 *
 * Load order (first value wins): real process env → `.env.<ENV>` → `.env`.
 * The result is validated once at startup; a missing or malformed value stops
 * the run immediately with a readable message instead of failing deep inside a test.
 */
const selectedEnv = (process.env.ENV ?? 'dev') as EnvironmentName;
loadDotenv({ path: [`.env.${selectedEnv}`, '.env'], quiet: true });

const booleanFlag = z
  .stringbool({ truthy: ['true', '1', 'yes'], falsy: ['false', '0', 'no', ''] })
  .default(false);

const envSchema = z
  .object({
    ENV: z.enum(ENVIRONMENTS).default('dev'),
    BASE_URL: z.url().optional(),
    API_BASE_URL: z.url().optional(),

    USER_EMAIL: z.email({
      error: 'USER_EMAIL must be the email of an existing EventHub account (see .env.example)',
    }),
    USER_PASSWORD: z
      .string({ error: 'USER_PASSWORD is required (see .env.example)' })
      .min(8, 'USER_PASSWORD must be at least 8 characters'),

    ACCOUNT_NAMESPACE: z
      .string()
      .regex(/^[a-z0-9]{1,16}$/, 'ACCOUNT_NAMESPACE must be 1-16 lowercase letters or digits')
      .default('local'),
    PLAYGROUND_URL: z.url().default('https://the-internet.herokuapp.com'),

    WORKERS: z
      .string()
      .regex(/^\d+%?$/, 'WORKERS must be a number or a percentage')
      .optional(),
    API_RESPONSE_BUDGET_MS: z.coerce.number().int().positive().default(3_000),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
    TRUST_SYSTEM_CA: booleanFlag,
    CI: booleanFlag,
  })
  .transform((raw) => {
    const preset = ENVIRONMENT_PRESETS[raw.ENV];
    return {
      ...raw,
      BASE_URL: stripTrailingSlash(raw.BASE_URL ?? preset.baseUrl),
      API_BASE_URL: stripTrailingSlash(raw.API_BASE_URL ?? preset.apiBaseUrl),
    };
  });

export type Env = z.infer<typeof envSchema>;

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

function parseEnv(): Env {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    throw new Error(
      `Invalid test configuration for ENV="${selectedEnv}".\n` +
        `${z.prettifyError(result.error)}\n\n` +
        'Copy .env.example to .env and fill in the missing values, or export them in your shell / CI secrets.',
    );
  }
  return result.data;
}

export const env: Readonly<Env> = Object.freeze(parseEnv());
