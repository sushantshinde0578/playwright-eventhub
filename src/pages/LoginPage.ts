import { ROUTES } from '@/config/constants';
import type { Credentials } from '@/schemas';
import { step } from '@/utils/step';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  protected readonly path = ROUTES.login;
  readonly readyMarker = this.heading('Sign in to EventHub');

  readonly emailInput = this.page.getByLabel('Email');
  readonly passwordInput = this.page.getByLabel('Password');
  readonly signInButton = this.page.getByRole('button', { name: 'Sign In' });
  readonly registerLink = this.page.getByRole('link', { name: 'Register' });
  readonly apiDocsLink = this.page.getByRole('link', { name: 'API Documentation (Swagger)' });
  /** Marketing banner whose content changes independently of the app. */
  readonly promoBanner = this.page.getByTestId('qa-summit-banner');

  validationError(message: string | RegExp) {
    return this.page.getByText(message);
  }

  @step('sign in as {0.email}')
  async signInAs(credentials: Credentials): Promise<void> {
    await this.emailInput.fill(credentials.email);
    await this.passwordInput.fill(credentials.password);
    await this.signInButton.click();
  }

  @step('submit the empty form')
  async submitEmpty(): Promise<void> {
    await this.signInButton.click();
  }
}
