import type { Faker } from '@faker-js/faker';
import { createBookingInputSchema, type CreateBookingInput } from '@/schemas';
import { randomFaker } from '../faker';

export type CustomerDetails = Pick<
  CreateBookingInput,
  'customerName' | 'customerEmail' | 'customerPhone'
>;

/** A customer filling the booking form: realistic, valid by default. */
export function buildCustomer(
  overrides: Partial<CustomerDetails> = {},
  faker: Faker = randomFaker(),
): CustomerDetails {
  return {
    customerName: faker.person.fullName(),
    customerEmail: faker.internet.email({ provider: 'example.com' }).toLowerCase(),
    customerPhone: faker.string.numeric({ length: 10, allowLeadingZeros: false }),
    ...overrides,
  };
}

export function buildBooking(
  eventId: number,
  overrides: Partial<CreateBookingInput> = {},
  faker: Faker = randomFaker(),
): CreateBookingInput {
  return createBookingInputSchema.parse({
    eventId,
    quantity: 1,
    ...buildCustomer({}, faker),
    ...overrides,
  });
}
