import { step } from '@/utils/step';
import { BaseComponent } from './BaseComponent';

export type FieldValues = Record<string, string | number>;

/**
 * Generic form driven by accessible labels: `fill({ 'Title': 'x', 'Price ($)': 10 })`.
 * <select> elements are detected and handled with selectOption.
 */
export class FormComponent extends BaseComponent {
  field(label: string) {
    return this.root.getByLabel(label, { exact: false });
  }

  /** Inline validation message rendered under a field. */
  validationError(message: string | RegExp) {
    return this.root.getByText(message);
  }

  @step('fill form')
  async fill(values: FieldValues): Promise<void> {
    for (const [label, value] of Object.entries(values)) {
      const field = this.field(label);
      const tag = await field.evaluate((el) => el.tagName.toLowerCase());
      if (tag === 'select') await field.selectOption(String(value));
      else await field.fill(String(value));
    }
  }

  submitButton(name: string | RegExp) {
    return this.root.getByRole('button', { name });
  }
}
