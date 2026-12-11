import type { Page } from '@playwright/test';
import { step } from '@/utils/step';
import { BaseComponent } from './BaseComponent';

/** Modal confirmation dialog ("Cancel this booking?", "Delete this event?"). */
export class ConfirmDialog extends BaseComponent {
  static in(page: Page, name?: string | RegExp): ConfirmDialog {
    return new ConfirmDialog(page.getByRole('dialog', name ? { name } : {}));
  }

  readonly heading = this.root.getByRole('heading');
  readonly closeButton = this.root.getByRole('button', { name: 'Close' });
  readonly dismissButton = this.root.getByRole('button', { name: 'Cancel', exact: true });
  readonly confirmButton = this.root.getByTestId('confirm-dialog-yes');

  @step('confirm dialog')
  async confirm(): Promise<void> {
    await this.confirmButton.click();
  }

  @step('dismiss dialog')
  async dismiss(): Promise<void> {
    await this.dismissButton.click();
  }
}
