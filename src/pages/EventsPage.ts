import { EventCard } from '@/components';
import { ROUTES } from '@/config/constants';
import { step } from '@/utils/step';
import { BasePage } from './BasePage';

export class EventsPage extends BasePage {
  protected readonly path = ROUTES.events;
  readonly readyMarker = this.heading('Upcoming Events', 1);

  readonly searchInput = this.page.getByPlaceholder('Search events, venues…');
  // The two <select> filters have no accessible name; scope each by an option it owns.
  readonly categoryFilter = this.page
    .getByRole('combobox')
    .filter({ has: this.page.getByRole('option', { name: 'All Categories' }) });
  readonly cityFilter = this.page
    .getByRole('combobox')
    .filter({ has: this.page.getByRole('option', { name: 'All Cities' }) });
  readonly clearFiltersButton = this.page.getByRole('button', { name: 'Clear filters' });
  readonly eventCards = this.page.getByTestId('event-card');
  readonly addEventButton = this.page.getByRole('button', { name: 'Add New Event' });

  readonly noResultsState = this.heading('No events found');
  readonly errorState = this.heading("Couldn't load events");

  card(title: string): EventCard {
    return new EventCard(
      this.eventCards.filter({ has: this.page.getByRole('heading', { name: title, exact: true }) }),
    );
  }

  /**
   * Search is debounced, then committed to the URL. Waiting for the URL mirrors a
   * user waiting for results, and avoids an app race where a filter change made
   * during the debounce silently drops the pending search term.
   */
  @step('search for "{0}"')
  async search(term: string): Promise<void> {
    await this.searchInput.fill(term);
    await this.waitForQueryParam('search', term);
  }

  @step('filter by category {0}')
  async filterByCategory(category: string): Promise<void> {
    // Option labels carry an emoji prefix ("🎵 Concert"), so match on the value.
    await this.categoryFilter.selectOption({ value: category });
    await this.waitForQueryParam('category', category);
  }

  @step('filter by city {0}')
  async filterByCity(city: string): Promise<void> {
    await this.cityFilter.selectOption({ label: city });
    await this.waitForQueryParam('city', city);
  }

  private async waitForQueryParam(name: string, value: string): Promise<void> {
    await this.page.waitForURL((url) => url.searchParams.get(name) === value);
  }

  @step('open event "{0}"')
  async openEvent(title: string): Promise<void> {
    await this.card(title).title.click();
  }
}
