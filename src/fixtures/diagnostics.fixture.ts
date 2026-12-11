import { test as base } from '@playwright/test';

/**
 * Auto fixture: records browser console errors and uncaught page exceptions and
 * attaches them to the report when a test fails. Traces, screenshots and videos
 * are configured in playwright.config.ts.
 */
export const test = base.extend<{ browserDiagnostics: undefined }>({
  browserDiagnostics: [
    async ({ page }, use, testInfo) => {
      const entries: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') entries.push(`[console.error] ${message.text()}`);
      });
      page.on('pageerror', (error) => entries.push(`[pageerror] ${error.message}`));

      await use(undefined);

      if (testInfo.status !== testInfo.expectedStatus && entries.length) {
        await testInfo.attach('browser-console.txt', {
          body: entries.join('\n'),
          contentType: 'text/plain',
        });
      }
    },
    { auto: true },
  ],
});
