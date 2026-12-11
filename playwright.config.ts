import { defineConfig, devices, type ReporterDescription } from '@playwright/test';
import { TEST_ID_ATTRIBUTE, TIMEOUTS } from './src/config/constants';
import { env } from './src/config/env';
import { trustSystemCertificateAuthorities } from './src/config/tls';

if (env.TRUST_SYSTEM_CA) trustSystemCertificateAuthorities();

const isCI = env.CI;

/** Suites that only need one desktop engine: rendering/axe results are engine-agnostic enough. */
const CHROMIUM_ONLY = ['**/visual/**', '**/a11y/**'];
const MOBILE_ONLY = ['**/responsive/**'];
const NOT_IN_BROWSERS = ['**/api/**'];

/** WORKERS env ("4" or "50%") wins; otherwise 2 on CI runners, half the CPU cores locally. */
function resolveWorkers(): number | string {
  if (env.WORKERS) return env.WORKERS.endsWith('%') ? env.WORKERS : Number(env.WORKERS);
  return isCI ? 2 : '50%';
}

const reporters: ReporterDescription[] = isCI
  ? [
      ['blob', { outputDir: 'blob-report' }], // merged across shards by the CI "report" job
      ['junit', { outputFile: 'reports/junit/results.xml' }],
      ['github'],
      ['list'],
    ]
  : [
      ['list'],
      ['html', { outputFolder: 'reports/html', open: 'never' }],
      ['junit', { outputFile: 'reports/junit/results.xml' }],
    ];

export default defineConfig({
  testDir: './tests',
  outputDir: 'test-results',
  snapshotPathTemplate:
    '{testDir}/__screenshots__/{platform}/{projectName}/{testFilePath}/{arg}{ext}',

  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: resolveWorkers(),
  reporter: reporters,

  timeout: TIMEOUTS.test,
  expect: {
    timeout: TIMEOUTS.expect,
    toHaveScreenshot: { animations: 'disabled', caret: 'hide', maxDiffPixelRatio: 0.01 },
  },

  use: {
    baseURL: env.BASE_URL,
    testIdAttribute: TEST_ID_ATTRIBUTE,
    actionTimeout: TIMEOUTS.action,
    navigationTimeout: TIMEOUTS.navigation,
    locale: 'en-US',
    timezoneId: 'UTC',
    trace: isCI ? 'on-first-retry' : 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'setup',
      testDir: './src/auth',
      testMatch: /.*\.setup\.ts/,
    },
    {
      name: 'api',
      testDir: './tests/api',
      dependencies: ['setup'],
    },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      testIgnore: [...NOT_IN_BROWSERS, ...MOBILE_ONLY],
      dependencies: ['setup'],
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
      testIgnore: [...NOT_IN_BROWSERS, ...MOBILE_ONLY, ...CHROMIUM_ONLY],
      dependencies: ['setup'],
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
      testIgnore: [...NOT_IN_BROWSERS, ...MOBILE_ONLY, ...CHROMIUM_ONLY],
      dependencies: ['setup'],
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 7'] },
      testIgnore: [...NOT_IN_BROWSERS, ...CHROMIUM_ONLY],
      dependencies: ['setup'],
    },
    {
      name: 'mobile-safari',
      use: { ...devices['iPhone 15'] },
      testIgnore: [...NOT_IN_BROWSERS, ...CHROMIUM_ONLY],
      dependencies: ['setup'],
    },
  ],
});
