import type { Locator, Page } from '@playwright/test';

/**
 * A reusable widget scoped to a root locator, so the same class works wherever
 * the widget appears (a dialog, a table inside a card, a form on any page).
 */
export abstract class BaseComponent {
  constructor(readonly root: Locator) {}

  protected get page(): Page {
    return this.root.page();
  }
}
