import { expect as baseExpect } from '@playwright/test';
import { z } from 'zod';
import type { ApiResponse } from '@/api';
import type { AxeResults } from './a11y.fixture';

/**
 * Domain-specific matchers so tests stay declarative:
 *   expect(body).toMatchSchema(eventSchema)
 *   expect(response).toRespondWithin(env.API_RESPONSE_BUDGET_MS)
 *   expect(axeResults).toHaveNoA11yViolations()
 */
export const expect = baseExpect.extend({
  toMatchSchema(received: unknown, schema: z.ZodType) {
    const result = schema.safeParse(received);
    return {
      name: 'toMatchSchema',
      pass: result.success,
      message: () =>
        result.success
          ? 'Expected value NOT to match the schema, but it did.'
          : `Value does not match schema:\n${z.prettifyError(result.error)}\n\nReceived: ${JSON.stringify(received, null, 2).slice(0, 2_000)}`,
    };
  },

  toRespondWithin(received: ApiResponse<unknown>, budgetMs: number) {
    const pass = received.durationMs <= budgetMs;
    return {
      name: 'toRespondWithin',
      pass,
      message: () =>
        `${received.method} ${received.url} took ${received.durationMs}ms; budget is ${budgetMs}ms.`,
    };
  },

  toHaveNoA11yViolations(received: AxeResults) {
    const violations = received.violations;
    return {
      name: 'toHaveNoA11yViolations',
      pass: violations.length === 0,
      message: () =>
        `Found ${violations.length} accessibility violation(s) on ${received.url}:\n` +
        violations
          .map(
            (v) =>
              `  • [${v.impact ?? 'n/a'}] ${v.id}: ${v.help} (${v.nodes.length} node(s))\n` +
              v.nodes
                .slice(0, 3)
                .map((n) => `      ${n.target.join(' ')}`)
                .join('\n') +
              `\n      ${v.helpUrl}`,
          )
          .join('\n'),
    };
  },
});
