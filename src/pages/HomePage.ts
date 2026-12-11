import { ROUTES } from '@/config/constants';
import { BasePage } from './BasePage';

export class HomePage extends BasePage {
  protected readonly path = ROUTES.home;
  readonly readyMarker = this.heading(/Discover & Book/, 1);

  readonly browseEventsLink = this.page.getByRole('link', { name: 'Browse Events →' });
  readonly featuredHeading = this.heading('Featured Events');
  readonly featuredEvents = this.page.getByTestId('event-card');
}
