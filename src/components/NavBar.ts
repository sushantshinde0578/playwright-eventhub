import type { Page } from '@playwright/test';
import { step } from '@/utils/step';
import { BaseComponent } from './BaseComponent';

export type NavLink = 'Home' | 'Events' | 'My Bookings' | 'API Docs';

/** Top navigation. Collapses behind a "Toggle menu" button on small viewports. */
export class NavBar extends BaseComponent {
  static in(page: Page): NavBar {
    return new NavBar(
      page.getByRole('navigation').filter({ has: page.getByRole('link', { name: 'EventHub' }) }),
    );
  }

  readonly brandLink = this.root.getByRole('link', { name: 'EventHub' });
  readonly menuToggle = this.root.getByRole('button', { name: 'Toggle menu' });
  readonly logoutButton = this.root.getByRole('button', { name: 'Logout' });

  link(name: NavLink) {
    return this.root.getByRole('link', { name, exact: true });
  }

  /**
   * The signed-in user's email. It is rendered twice (desktop bar + mobile menu)
   * with only one shown per viewport, so scope to the visible copy.
   */
  userEmail(email: string) {
    return this.root.getByText(email, { exact: true }).filter({ visible: true });
  }

  /** Opens the mobile menu when the bar is collapsed; no-op on desktop. */
  @step('expand menu if collapsed')
  async expand(): Promise<void> {
    if ((await this.menuToggle.isVisible()) && !(await this.logoutButton.isVisible())) {
      await this.menuToggle.click();
    }
  }

  @step('go to {0}')
  async goTo(name: NavLink): Promise<void> {
    await this.expand();
    await this.link(name).click();
  }

  @step('log out')
  async logout(): Promise<void> {
    await this.expand();
    await this.logoutButton.click();
  }
}
