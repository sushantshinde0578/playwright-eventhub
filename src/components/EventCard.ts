import { step } from '@/utils/step';
import { BaseComponent } from './BaseComponent';

/** An event tile in the catalogue / featured list. Root: an `event-card` article. */
export class EventCard extends BaseComponent {
  readonly title = this.root.getByRole('heading', { level: 3 });
  readonly bookNowLink = this.root.getByTestId('book-now-btn');

  categoryBadge(category: string) {
    return this.root.getByText(category, { exact: true });
  }

  @step('open event via "Book Now"')
  async bookNow(): Promise<void> {
    await this.bookNowLink.click();
  }
}
