import { toDateTimeLocal } from '@/utils/date';
import { step } from '@/utils/step';
import { BaseComponent } from './BaseComponent';

/** Wrapper for <input type="datetime-local">; root is the input itself. */
export class DateTimePicker extends BaseComponent {
  @step('pick date {0}')
  async pick(date: Date): Promise<void> {
    await this.root.fill(toDateTimeLocal(date));
  }

  value(): Promise<string> {
    return this.root.inputValue();
  }
}
