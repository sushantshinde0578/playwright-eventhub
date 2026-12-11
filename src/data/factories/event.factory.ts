import type { Faker } from '@faker-js/faker';
import {
  createEventInputSchema,
  EVENT_CATEGORIES,
  type CreateEventInput,
  type EventCategory,
} from '@/schemas';
import { daysFromNow } from '@/utils/date';
import { CITIES } from '../static/reference-data';
import { randomFaker, TEST_DATA_PREFIX, uniqueId } from '../faker';

/**
 * Fluent builder for event payloads. Every build() is schema-validated, so an
 * invalid default can never silently reach the API.
 *
 *   const event = new EventBuilder().inCategory('Sports').withSeats(3).build();
 */
export class EventBuilder {
  private readonly draft: CreateEventInput;
  private readonly adjective: string;
  private customTitle: string | undefined;

  constructor(faker: Faker = randomFaker()) {
    this.adjective = capitalise(faker.word.adjective());
    this.draft = {
      title: '', // composed in build() so it reflects the final category
      description: faker.lorem.sentence(),
      category: faker.helpers.arrayElement(EVENT_CATEGORIES),
      venue: `${faker.location.buildingNumber()} ${faker.location.street()}`,
      city: faker.helpers.arrayElement(CITIES),
      eventDate: daysFromNow(faker.number.int({ min: 30, max: 300 })).toISOString(),
      price: faker.number.int({ min: 10, max: 500 }),
      totalSeats: faker.number.int({ min: 50, max: 200 }),
    };
  }

  withTitle(title: string): this {
    this.customTitle = title;
    return this;
  }

  inCategory(category: EventCategory): this {
    this.draft.category = category;
    return this;
  }

  inCity(city: string): this {
    this.draft.city = city;
    return this;
  }

  withPrice(price: number): this {
    this.draft.price = price;
    return this;
  }

  withSeats(totalSeats: number): this {
    this.draft.totalSeats = totalSeats;
    return this;
  }

  on(date: Date): this {
    this.draft.eventDate = date.toISOString();
    return this;
  }

  build(): CreateEventInput {
    const title =
      this.customTitle ??
      `${TEST_DATA_PREFIX} ${this.adjective} ${this.draft.category} ${uniqueId(6)}`;
    return createEventInputSchema.parse({ ...this.draft, title });
  }
}

export const anEvent = (faker?: Faker): EventBuilder => new EventBuilder(faker);

function capitalise(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}
