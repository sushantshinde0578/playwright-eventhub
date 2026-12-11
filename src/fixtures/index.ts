import { mergeTests } from '@playwright/test';
import { test as a11yTest } from './a11y.fixture';
import { test as dataTest } from './data.fixture';
import { test as diagnosticsTest } from './diagnostics.fixture';
import { test as pagesTest } from './pages.fixture';

/**
 * The one `test` every spec imports. Page objects, API services, test data and
 * a11y scanning are injected — specs never `new` them up themselves.
 */
export const test = mergeTests(dataTest, pagesTest, a11yTest, diagnosticsTest);
export { expect } from './expect';
export type { KnownA11yIssue } from './a11y.fixture';
export { EMPTY_STORAGE_STATE } from '@/auth/accounts';
