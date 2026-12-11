import { test as apiTest } from './api.fixture';
import { TestDataManager } from './TestDataManager';

export interface DataFixtures {
  testData: TestDataManager;
}

export const test = apiTest.extend<DataFixtures>({
  testData: async ({ eventService, bookingService }, use, testInfo) => {
    const manager = new TestDataManager(eventService, bookingService, testInfo);
    await use(manager);
    await manager.cleanup();
  },
});
