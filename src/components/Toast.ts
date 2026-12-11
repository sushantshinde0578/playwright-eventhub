import type { Page } from '@playwright/test';
import { step } from '@/utils/step';
import { BaseComponent } from './BaseComponent';

/**
 * Transient notifications. The app renders them in an aria-live region without
 * a role, so the region itself is located by its ARIA attribute.
 */
export class Toast extends BaseComponent {
  static in(page: Page): Toast {
    // The live region has no role; aria-live is a semantic attribute, not styling.
    return new Toast(page.locator('[aria-live="polite"]'));
  }

  message(text: string | RegExp) {
    return this.root.getByText(text);
  }

  readonly dismissButtons = this.root.getByRole('button', { name: 'Dismiss' });

  @step('dismiss toast "{0}"')
  async dismiss(text: string): Promise<void> {
    await this.root
      .getByRole('paragraph')
      .filter({ hasText: text })
      .locator('..')
      .getByRole('button', { name: 'Dismiss' })
      .click();
  }
}
