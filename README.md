# EventHub Playwright Framework

Production-grade end-to-end, API, visual and accessibility test automation for the
[EventHub](https://eventhub.rahulshettyacademy.com) demo app, built with Playwright and
TypeScript (strict).

| Layer              | Choice                                                                                |
| ------------------ | ------------------------------------------------------------------------------------- |
| Runner             | `@playwright/test` 1.66 (Chromium, Firefox, WebKit, Pixel 7, iPhone 15)               |
| Language           | TypeScript 6 (strict, `noUncheckedIndexedAccess`), Node 26 (`.nvmrc`)                 |
| Config & contracts | zod 4 for env validation and API response schemas                                     |
| Test data          | @faker-js/faker builders and factories, seedable                                      |
| Accessibility      | @axe-core/playwright (WCAG 2.2 AA)                                                    |
| Quality gates      | ESLint 10 (typescript-eslint strict-type-checked, eslint-plugin-playwright), Prettier |

---

## Quick start

```bash
nvm use                      # Node 26
npm ci
npx playwright install --with-deps
cp .env.example .env         # then set USER_EMAIL / USER_PASSWORD
npm test
npm run report               # open the HTML report
```

`USER_EMAIL` / `USER_PASSWORD` must belong to an existing EventHub account; register one at
`/register` if needed. The run stops immediately with a readable message if they are
missing or wrong.

> **Behind a corporate proxy?** If you see `self-signed certificate in certificate chain`,
> set `TRUST_SYSTEM_CA=true`. Node then also trusts the OS certificate store. TLS
> verification stays on; nothing is disabled. Browsers already use the OS store.

---

## Project layout

```
.github/workflows/playwright.yml   CI: static checks → 4 sharded jobs → merged report
src/
  config/      env.ts (zod-validated), environments.ts (dev/staging/prod presets), constants.ts, tls.ts
  pages/       Page Objects extending BasePage (+ playground/ pages for browser-capability demos)
  components/  NavBar, Toast, ConfirmDialog, DataTable, FormComponent, DateTimePicker, EventCard, BookingForm
  fixtures/    test.extend() fixtures merged into one `test`; custom expect matchers
  api/         ApiClient (APIRequestContext wrapper) + Auth/Event/Booking/System services
  auth/        setup project, per-worker accounts, storageState files
  data/        EventBuilder, booking/user factories, reference data, mock API payloads
  schemas/     zod contracts for every API response
  utils/       logger, @step decorator, date/money formatting, retry
tests/
  smoke/  e2e/  ui/  api/  visual/  a11y/
playwright.config.ts · merge.config.ts · Dockerfile · docker-compose.yml
```

---

## Running tests

| Script                                           | What it runs                                           |
| ------------------------------------------------ | ------------------------------------------------------ |
| `npm test`                                       | Everything, all projects                               |
| `npm run test:smoke`                             | `@smoke` critical path (UI + API health), every commit |
| `npm run test:regression`                        | `@regression` functional suite                         |
| `npm run test:e2e`                               | `@e2e` multi-step journeys                             |
| `npm run test:api`                               | The `api` project only (no browser)                    |
| `npm run test:a11y`                              | `@a11y` axe scans                                      |
| `npm run test:visual`                            | `@visual` screenshot comparisons                       |
| `npm run test:security`                          | `@security` auth and authorization checks              |
| `npm run test:mobile`                            | `mobile-chrome` + `mobile-safari` projects             |
| `npm run test:update-snapshots`                  | Regenerate visual baselines for this OS                |
| `npm run test:headed` / `test:debug` / `test:ui` | Chromium headed / Inspector / UI mode                  |
| `npm run report`                                 | Open the last HTML report                              |
| `npm run lint` / `typecheck` / `format`          | Static checks                                          |
| `npm run validate`                               | lint + typecheck + format check + full test run        |

Any Playwright CLI flag still works, e.g. `npx playwright test --grep @hybrid --project=webkit`.

### Environments

`ENV=dev|staging|prod` selects URL presets in `src/config/environments.ts`. Values load in
this order, first one wins: real environment variables → `.env.<ENV>` → `.env`. Every
value, including `BASE_URL` and `API_BASE_URL`, can be overridden without code changes.
See `.env.example` for the full list.

### Projects

| Project                                                | Runs                                                        |
| ------------------------------------------------------ | ----------------------------------------------------------- |
| `setup`                                                | Provisions and signs in worker accounts (dependency of all) |
| `api`                                                  | `tests/api` without a browser                               |
| `chromium`                                             | smoke, e2e, ui, **visual**, **a11y**                        |
| `firefox`, `webkit`                                    | smoke, e2e, ui                                              |
| `mobile-chrome` (Pixel 7), `mobile-safari` (iPhone 15) | smoke, e2e, ui, **ui/responsive**                           |

Visual and a11y run on Chromium only: one baseline set and engine-agnostic axe results.
Responsive specs run only on the mobile projects.

---

## Design decisions

### Authentication: one sandbox account per worker

Every EventHub account is a private sandbox **capped at 6 events**; the oldest is replaced
silently. Parallel workers sharing one account would evict each other's data, which
produces random failures. So:

1. The `setup` project (`src/auth/auth.setup.ts`) verifies `USER_EMAIL`, then derives one
   account per worker slot with a plus-alias:
   `you+<namespace>s<shard>w<worker>@domain`. It registers the account if it doesn't exist
   yet, **wipes the sandbox**, and saves `.auth/user.s<shard>.w<worker>.json` (git-ignored).
2. The `storageState` fixture gives each worker its own file, so every test starts signed
   in and nobody logs in through the UI per test. The token lives in
   `localStorage["eventhub_token"]`, which storageState captures.
3. Tests of the login flow itself opt out with `test.use({ storageState: EMPTY_STORAGE_STATE })`.

Accounts are reused run after run; the count is bounded by `workers × shards`. Add a role
in `src/auth/roles.ts` and the setup project provisions it too.

### Test data and isolation

- Tests create what they need through the API with `testData.createEvent()` /
  `createBooking()` / `createEventWithBooking()`. The `testData` fixture deletes everything
  in teardown, even when the test fails. UI-created data is registered with
  `testData.trackEventByTitle()`.
- Builders validate their output with the zod input schema:
  `anEvent().inCategory('Sports').withSeats(3).build()`.
- `seededFaker(42)` makes data reproducible. Server-unique values still get a random suffix.
- Tests never touch the shared, read-only "featured" events, which other users book too.
- Time-dependent UI is driven with `page.clock` (refund check), and impossible-to-produce
  states with `page.route` (500s, dropped connections, latency, empty data).

### Page Objects and components

- Locator priority: `getByRole` → `getByLabel` → `getByPlaceholder` → `getByText` →
  `getByTestId`. No XPath, no `nth-child`; ESLint enforces both.
- **Page objects never assert.** ESLint blocks importing `expect` in `src/pages` and
  `src/components`. They return locators and perform actions; tests assert.
- Action methods use a `@step()` decorator, so reports read as business steps
  (`EventDetailPage › book 2 ticket(s) for Asha Rao`).
- Components take a root locator, so `new DataTable(anyTable)` or
  `ConfirmDialog.in(page, 'Delete this event?')` work anywhere.
- No `waitForTimeout`, no `networkidle` (lint errors). Synchronisation uses web-first
  assertions, `expect.poll`, or waiting for app state, e.g. the events page waits for its
  debounced search to reach the URL.

### API layer

`ApiClient` wraps `APIRequestContext` with base URL, bearer auth, timing, redacted logging,
optional `expectStatus` and zod `schema` validation, and one error format (`ApiError`,
`ApiContractError`). Services (`EventService.create()`, `BookingService.getByRef()`, …)
validate by default. Negative tests call the client directly and assert with the custom
matchers `toMatchSchema()` and `toRespondWithin()`.

---

## Coverage

| Category                   | Where                                                                                                                                                                                                 |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Smoke                      | `tests/smoke/critical-path.spec.ts`, `tests/api/system.spec.ts`                                                                                                                                       |
| Functional UI              | `tests/ui/{auth,events,booking,bookings,admin}` covers positive, negative, boundary values (password length, phone digits, ticket quantity, price/seats), validation messages, empty and error states |
| End-to-end                 | `tests/e2e/book-and-cancel-journey.spec.ts` (publish → discover → book → review → cancel)                                                                                                             |
| API                        | `tests/api/*`: contract (zod), behaviour, pagination/filters, 400/401/404 negatives, response-time budget, headers                                                                                    |
| Hybrid                     | `tests/ui/hybrid/api-seeded-data.spec.ts`                                                                                                                                                             |
| Visual regression          | `tests/visual/visual-regression.spec.ts` (mocked data + masks)                                                                                                                                        |
| Accessibility              | `tests/a11y/accessibility.spec.ts` (6 key pages)                                                                                                                                                      |
| Responsive                 | `tests/ui/responsive/mobile-navigation.spec.ts`                                                                                                                                                       |
| Cross-browser              | Every UI spec runs on all 5 browser projects                                                                                                                                                          |
| Security basics            | `tests/ui/security/access-control.spec.ts`, `tests/api/authorization.spec.ts`                                                                                                                         |
| Resilience                 | `tests/ui/resilience/network-failures.spec.ts`                                                                                                                                                        |
| Time control               | `tests/ui/booking/refund-eligibility.spec.ts` (`page.clock`)                                                                                                                                          |
| New tab / popup            | `tests/ui/browser-features/new-tab.spec.ts`                                                                                                                                                           |
| Upload / download / iframe | `tests/ui/browser-features/files-and-frames.spec.ts` *                                                                                                                                                |

\* EventHub has no upload, download or iframe features. These examples run against
`PLAYGROUND_URL` (default `the-internet.herokuapp.com`) using the same page-object
conventions.

### Adding tests

1. **New page:** add `src/pages/FooPage.ts` extending `BasePage`. Set `path` and
   `readyMarker`, expose locators and `@step` actions, then register a fixture in
   `src/fixtures/pages.fixture.ts`.
2. **New API resource:** add a zod schema in `src/schemas/`, a service in
   `src/api/services/`, and a fixture in `api.fixture.ts`.
3. **New spec:** put it in the matching `tests/` folder and import
   `{ test, expect } from '@/fixtures'`. Give `test.describe` a `{ tag: [...] }` from
   `TAGS`, and create data through `testData`.
4. Run `npm run validate` before pushing.

---

## Visual regression: updating baselines

Baselines are per OS: `tests/__screenshots__/<platform>/<project>/...`. Font rendering
differs between Windows, macOS and Linux, so CI (Linux) needs Linux baselines.

1. Change the UI deliberately, run `npm run test:visual`, and inspect the diff in the HTML
   report.
2. If the change is intended, regenerate:
   - **Local OS:** `npm run test:update-snapshots`
   - **Linux / CI:** run the workflow manually with **update_snapshots = true**, download the
     `linux-visual-baselines` artifact into `tests/__screenshots__/linux/`, or run
     `docker compose run --rm update-snapshots`
3. Review the new PNGs and commit them with the UI change.

Dynamic content is handled at the source: event and booking API responses are mocked with
fixed fixtures, and anything still volatile (the signed-in email, the marketing banner) is
masked. Animations and the caret are disabled.

## Accessibility

Each scan checks WCAG 2.2 AA tags. Any violation fails the test, with a readable summary
plus the full axe JSON attached to the report. Violations that are already triaged are
listed per page in `KNOWN_ISSUES` in `tests/a11y/accessibility.spec.ts`. They are excluded so
that **new** issues still fail, and they appear as report annotations until fixed.

Open product issues found by this suite (2026-12-11):

- `color-contrast` (serious): muted gray, amber and emerald text and badges on every page.
- `select-name` (critical): the category and city filters on `/events` have no accessible name.
- Registration inputs have visible labels that aren't programmatically associated
  (the suite falls back to placeholders).

## API findings

Documented in the tests as `spec-drift` annotations or `test.fail()` known defects:

| Observation                       | Expected (OpenAPI) | Actual                                  |
| --------------------------------- | ------------------ | --------------------------------------- |
| `price`, `totalPrice` type        | number             | decimal **string** (`"1500"`)           |
| Booking reference format          | `EVT-XXXXXX`       | first letter of event title + `-XXXXXX` |
| Login with unknown email          | 404                | 400 (better: no user enumeration)       |
| Access to another user's resource | —                  | 404, never 403 (ownership hidden)       |
| `GET /events/abc`                 | 400/404            | **500** (known defect, `test.fail`)     |

---

## Reporting and debugging

- **Local:** `list` + HTML (`reports/html`) + JUnit (`reports/junit/results.xml`).
- **CI:** `blob` per shard, merged into HTML + JUnit by the `report` job, plus GitHub annotations.
- Failures keep a trace (`on-first-retry` in CI, `retain-on-failure` locally), a
  screenshot and a video. Browser console errors are attached automatically.
- `LOG_LEVEL=debug` logs every API call with secrets redacted.
- `npx playwright show-trace test-results/<test>/trace.zip` opens a trace.

## CI/CD

`.github/workflows/playwright.yml`:

1. **static-checks:** lint, typecheck, format check.
2. **test:** 4-way shard matrix, npm and browser caching (keyed by Playwright version),
   `npx playwright install --with-deps`, blob report and failure artifacts per shard.
   CI uses `retries: 2`, `forbidOnly`, and 2 workers per shard.
3. **report:** merges the blob reports into one HTML + JUnit artifact.
4. **update-snapshots** (manual dispatch): regenerates Linux baselines.

Required repository secrets: `EVENTHUB_USER_EMAIL`, `EVENTHUB_USER_PASSWORD`. A
`concurrency` group queues runs, because worker accounts are shared within the `ci`
namespace.

## Docker

```bash
docker compose build
docker compose run --rm tests                    # full suite
docker compose run --rm tests --grep @smoke      # any Playwright args
docker compose run --rm update-snapshots         # Linux visual baselines
```

The image is the official `mcr.microsoft.com/playwright:v1.66.0-noble`, pinned to the
same version as `package.json`.
