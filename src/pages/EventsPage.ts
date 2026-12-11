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
   * Search is debounced. Waiting for the filtered API response mirrors a user
   * waiting for results, and avoids two app races: a filter change made during the
   * debounce drops the pending search term, and clicking a card while the list is
   * being re-fetched can hit an element that is about to be replaced.
   */
  @step('search for "{0}"')
  async search(term: string): Promise<void> {
    await this.applyAndWaitForResults('search', term, () => this.searchInput.fill(term));
  }

  @step('filter by category {0}')
  async filterByCategory(category: string): Promise<void> {
    // Option labels carry an emoji prefix ("🎵 Concert"), so match on the value.
    await this.applyAndWaitForResults('category', category, () =>
      this.categoryFilter.selectOption({ value: category }),
    );
  }

  @step('filter by city {0}')
  async filterByCity(city: string): Promise<void> {
    await this.applyAndWaitForResults('city', city, () =>
      this.cityFilter.selectOption({ label: city }),
    );
  }

  private async applyAndWaitForResults(
    param: string,
    value: string,
    action: () => Promise<unknown>,
  ): Promise<void> {
    const results = this.page.waitForResponse((response) => {
      const url = new URL(response.url());
      return url.pathname.endsWith('/api/events') && url.searchParams.get(param) === value;
    });
    await action();
    await results;
  }

  @step('open event "{0}"')
  async openEvent(title: string): Promise<void> {
    await this.card(title).title.click();
    await this.page.waitForURL(/\/events\/\d+$/);
  }
}
