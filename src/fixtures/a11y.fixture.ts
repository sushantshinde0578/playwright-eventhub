import AxeBuilder from '@axe-core/playwright';
import { test as base } from '@playwright/test';

/** WCAG 2.2 AA — the level most regulations (ADA, EN 301 549) point at. */
export type AxeResults = Awaited<ReturnType<AxeBuilder['analyze']>>;

export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/**
 * A violation the team has triaged but not fixed yet. It is excluded from the
 * scan (so it does not mask NEW issues) and surfaced as a report annotation.
 */
export interface KnownA11yIssue {
  readonly ruleId: string;
  readonly reason: string;
}

export interface A11yScanOptions {
  include?: string;
  exclude?: string[];
  knownIssues?: readonly KnownA11yIssue[];
}

export interface A11yFixtures {
  scanA11y: (options?: A11yScanOptions) => Promise<AxeResults>;
}

export const test = base.extend<A11yFixtures>({
  scanA11y: async ({ page }, use, testInfo) => {
    let scanCount = 0;
    await use(async ({ include, exclude = [], knownIssues = [] } = {}) => {
      let builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
      if (include) builder = builder.include(include);
      for (const selector of exclude) builder = builder.exclude(selector);
      if (knownIssues.length) builder = builder.disableRules(knownIssues.map((k) => k.ruleId));

      const results = await builder.analyze();
      await testInfo.attach(`axe-report-${++scanCount}.json`, {
        body: JSON.stringify(
          { url: results.url, violations: results.violations, incomplete: results.incomplete },
          null,
          2,
        ),
        contentType: 'application/json',
      });
      for (const issue of knownIssues) {
        testInfo.annotations.push({
          type: 'a11y-known-issue',
          description: `${issue.ruleId} — ${issue.reason}`,
        });
      }
      return results;
    });
  },
});
