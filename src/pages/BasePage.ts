import type { Locator, Page, Response } from '@playwright/test';
import { ConfirmDialog, NavBar, Toast } from '@/components';
import { step } from '@/utils/step';

/**
 * Shared page behaviour. Page objects expose locators and perform actions;
 * they never assert — tests own every expectation.
 */
export abstract class BasePage {
  readonly navBar: NavBar;
  readonly toast: Toast;
  readonly footer: Locator;
  readonly main: Locator;
  /** Full-page spinner shown while the SPA resolves auth and data. */
  readonly loadingIndicator: Locator;

  /** Relative URL of the page (resolved against baseURL). */
  protected abstract readonly path: string;
  /** Element whose visibility means "this page has rendered". */
  abstract readonly readyMarker: Locator;

  constructor(readonly page: Page) {
    this.navBar = NavBar.in(page);
    this.toast = Toast.in(page);
    this.footer = page.getByRole('contentinfo');
    this.main = page.getByRole('main');
    this.loadingIndicator = page.getByRole('status', { name: 'Loading' });
  }

  dialog(name?: string | RegExp): ConfirmDialog {
    return ConfirmDialog.in(this.page, name);
  }

  heading(name: string | RegExp, level?: number) {
    return this.page.getByRole('heading', level === undefined ? { name } : { name, level });
  }

  /** Navigate to the page and wait until its ready marker renders. */
  async open(): Promise<Response | null> {
    const response = await this.page.goto(this.path);
    await this.waitUntilReady();
    return response;
  }

  @step('wait until page is ready')
  async waitUntilReady(): Promise<void> {
    await this.readyMarker.waitFor({ state: 'visible' });
  }
}
