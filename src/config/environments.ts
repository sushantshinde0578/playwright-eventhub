/**
 * Per-environment defaults. Every value can be overridden through env variables
 * (BASE_URL, API_BASE_URL), so a new environment only needs a new entry here or
 * a `.env.<name>` file.
 *
 * The public EventHub demo exposes a single deployment, so all three presets
 * point at it. In a real project each entry would target its own stack.
 */
export const ENVIRONMENTS = ['dev', 'staging', 'prod'] as const;
export type EnvironmentName = (typeof ENVIRONMENTS)[number];

export interface EnvironmentPreset {
  readonly baseUrl: string;
  readonly apiBaseUrl: string;
}

const PUBLIC_DEMO: EnvironmentPreset = {
  baseUrl: 'https://eventhub.rahulshettyacademy.com',
  apiBaseUrl: 'https://api.eventhub.rahulshettyacademy.com/api',
};

export const ENVIRONMENT_PRESETS: Record<EnvironmentName, EnvironmentPreset> = {
  dev: PUBLIC_DEMO,
  staging: PUBLIC_DEMO,
  prod: PUBLIC_DEMO,
};
