/** Framework-wide constants. Environment-specific values belong in env.ts, not here. */

export const TIMEOUTS = {
  test: 60_000,
  expect: 10_000,
  action: 15_000,
  navigation: 30_000,
  /** Per-request ceiling for APIRequestContext calls (seeding, cleanup, API tests). */
  api: 30_000,
  /** Generous ceiling for a whole beforeAll/setup step that talks to the remote API. */
  setup: 120_000,
} as const;

export const TEST_ID_ATTRIBUTE = 'data-testid';

export const AUTH = {
  storageDir: '.auth',
  /** The SPA keeps its JWT in localStorage under this key (no cookies are used). */
  tokenStorageKey: 'eventhub_token',
} as const;

/** Business rules of the app under test, used for boundary-value tests. */
export const APP_RULES = {
  maxEventsPerUser: 6,
  maxTicketsPerBooking: 10,
  minCustomerNameLength: 2,
  minPhoneDigits: 10,
  minLoginPasswordLength: 6,
  refundCheckDelayMs: 4_000,
} as const;

export const ROUTES = {
  home: '/',
  login: '/login',
  register: '/register',
  events: '/events',
  event: (id: number) => `/events/${id}`,
  bookings: '/bookings',
  booking: (id: number) => `/bookings/${id}`,
  adminEvents: '/admin/events',
} as const;

/** URL globs for page.route() — they match the API regardless of environment host. */
export const API_ROUTES = {
  events: '**/api/events?**',
  bookings: '**/api/bookings?**',
} as const;

/** Tags used with `{ tag }` so suites can be selected with --grep. */
export const TAGS = {
  smoke: '@smoke',
  regression: '@regression',
  e2e: '@e2e',
  api: '@api',
  hybrid: '@hybrid',
  visual: '@visual',
  a11y: '@a11y',
  security: '@security',
  resilience: '@resilience',
  mobile: '@mobile',
  playground: '@playground',
} as const;
