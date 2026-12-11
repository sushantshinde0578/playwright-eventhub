import type { Event } from '@/schemas';

/**
 * Canned API payloads for page.route() mocking: deterministic visual baselines,
 * empty states and error states that are impossible to produce on a shared server.
 */
const FIXED_TIMESTAMP = '2027-01-01T00:00:00.000Z';

function mockEvent(overrides: Partial<Event> & Pick<Event, 'id' | 'title'>): Event {
  return {
    description: 'Deterministic fixture event used for visual regression.',
    category: 'Conference',
    venue: 'Fixture Convention Centre',
    city: 'Bangalore',
    eventDate: '2027-06-15T09:00:00.000Z',
    price: '1500',
    totalSeats: 500,
    availableSeats: 320,
    imageUrl: null,
    isStatic: false,
    userId: 1,
    createdAt: FIXED_TIMESTAMP,
    updatedAt: FIXED_TIMESTAMP,
    ...overrides,
  };
}

export const MOCK_EVENTS: readonly Event[] = [
  mockEvent({ id: 9001, title: 'Fixture Tech Summit', category: 'Conference' }),
  mockEvent({
    id: 9002,
    title: 'Fixture Monsoon Concert',
    category: 'Concert',
    city: 'Mumbai',
    price: '2500',
    availableSeats: 5,
    totalSeats: 300,
  }),
  mockEvent({
    id: 9003,
    title: 'Fixture Cricket Final',
    category: 'Sports',
    city: 'Chennai',
    price: '800',
    availableSeats: 1200,
    totalSeats: 1500,
  }),
];

export function paginatedBody<T>(data: readonly T[]) {
  return {
    success: true,
    data,
    pagination: { total: data.length, page: 1, limit: 12, totalPages: data.length ? 1 : 0 },
  };
}

export const SERVER_ERROR_BODY = { success: false, error: 'Internal server error' } as const;
