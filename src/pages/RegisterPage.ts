import { ROUTES } from '@/config/constants';
import type { Credentials } from '@/schemas';
import { step } from '@/utils/step';
import { BasePage } from './BasePage';

export class RegisterPage extends BasePage {
  protected readonly path = ROUTES.register;
  readonly readyMarker = this.heading('Create your account');

  // Inputs have visible labels that are not programmatically associated (an a11y
  // defect), so placeholders are the most user-facing hook available.
  readonly emailInput = this.page.getByPlaceholder('you@email.com');
  readonly passwordInput = this.page.getByPlaceholder('Min 8 chars, uppercase, number & symbol');
  readonly confirmPasswordInput = this.page.getByPlaceholder('Repeat your password');
  readonly createAccountButton = this.page.getByRole('button', { name: 'Create Account' });
  readonly form = this.page.locator('form');
  readonly signInLink = this.page.getByRole('link', { name: 'Sign in' });

  passwordRule(rule: string) {
    return this.page.getByRole('listitem').filter({ hasText: rule });
  }

  validationError(message: string | RegExp) {
    return this.page.getByText(message);
  }

  @step('register as {0.email}')
  async register(credentials: Credentials, confirmPassword = credentials.password): Promise<void> {
    await this.emailInput.fill(credentials.email);
    await this.passwordInput.fill(credentials.password);
    await this.confirmPasswordInput.fill(confirmPassword);
    await this.createAccountButton.click();
  }
}
