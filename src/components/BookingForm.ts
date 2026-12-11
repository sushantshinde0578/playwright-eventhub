import type { CustomerDetails } from '@/data';
import { step } from '@/utils/step';
import { BaseComponent } from './BaseComponent';
import { FormComponent } from './FormComponent';

/** "Book Tickets" panel on the event detail page. */
export class BookingForm extends BaseComponent {
  private readonly form = new FormComponent(this.root);

  readonly increaseButton = this.root.getByRole('button', { name: '+', exact: true });
  readonly decreaseButton = this.root.getByRole('button', { name: '−', exact: true });
  readonly confirmButton = this.root.getByRole('button', { name: 'Confirm Booking' });
  readonly nameInput = this.form.field('Full Name');
  readonly emailInput = this.form.field('Email');
  readonly phoneInput = this.form.field('Phone Number');

  maxTicketsHint(max: number) {
    return this.root.getByText(`(max ${max})`);
  }

  /** Price breakdown line, e.g. "$100 × 2 tickets". */
  priceBreakdown(text: string) {
    return this.root.getByText(text);
  }

  validationError(message: string | RegExp) {
    return this.form.validationError(message);
  }

  @step('set ticket quantity to {0}')
  async setQuantity(quantity: number): Promise<void> {
    for (let i = 1; i < quantity; i++) await this.increaseButton.click();
  }

  @step('enter customer {0.customerName}')
  async fillCustomer(customer: CustomerDetails): Promise<void> {
    await this.nameInput.fill(customer.customerName);
    await this.emailInput.fill(customer.customerEmail);
    await this.phoneInput.fill(customer.customerPhone);
  }

  @step('confirm booking')
  async submit(): Promise<void> {
    await this.confirmButton.click();
  }
}
