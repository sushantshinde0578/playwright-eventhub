import { DataTable, DateTimePicker, FormComponent } from '@/components';
import { ROUTES } from '@/config/constants';
import type { CreateEventInput } from '@/schemas';
import { step } from '@/utils/step';
import { BasePage } from './BasePage';

/** Labels of the event form fields, as rendered (asterisk = required). */
export const EVENT_FORM_FIELDS = {
  title: 'Title*',
  description: 'Describe the event…',
  category: 'Category*',
  city: 'City*',
  venue: 'Venue*',
  date: 'Event Date & Time*',
  price: 'Price ($)*',
  seats: 'Total Seats*',
  imageUrl: 'Image URL (optional)',
} as const;

export class AdminEventsPage extends BasePage {
  protected readonly path = ROUTES.adminEvents;
  readonly readyMarker = this.heading('All Events', 2);

  readonly form = new FormComponent(this.page.getByTestId('admin-event-form'));
  readonly datePicker = new DateTimePicker(this.form.field(EVENT_FORM_FIELDS.date));
  readonly submitButton = this.page.getByTestId('add-event-btn');
  readonly eventsTable = new DataTable(this.page.getByRole('table'));
  readonly eventLimitNotice = this.page.getByText(/You can add up to/);

  row(title: string) {
    return this.eventsTable.row(title);
  }

  @step('fill event form with "{0.title}"')
  async fillEventForm(event: Partial<CreateEventInput>): Promise<void> {
    const f = EVENT_FORM_FIELDS;
    if (event.title !== undefined) await this.form.field(f.title).fill(event.title);
    if (event.description !== undefined)
      await this.page.getByPlaceholder(f.description).fill(event.description);
    if (event.category !== undefined)
      await this.form.field(f.category).selectOption(event.category);
    if (event.city !== undefined) await this.form.field(f.city).fill(event.city);
    if (event.venue !== undefined) await this.form.field(f.venue).fill(event.venue);
    if (event.eventDate !== undefined) await this.datePicker.pick(new Date(event.eventDate));
    if (event.price !== undefined) await this.form.field(f.price).fill(String(event.price));
    if (event.totalSeats !== undefined)
      await this.form.field(f.seats).fill(String(event.totalSeats));
  }

  @step('create event "{0.title}"')
  async createEvent(event: CreateEventInput): Promise<void> {
    await this.fillEventForm(event);
    await this.submitButton.click();
  }

  @step('start editing "{0}"')
  async startEditing(title: string): Promise<void> {
    await this.row(title).getByTestId('edit-event-btn').click();
  }

  @step('delete event "{0}"')
  async deleteEvent(title: string): Promise<void> {
    await this.row(title).getByTestId('delete-event-btn').click();
    await this.dialog('Delete this event?').confirm();
  }
}
