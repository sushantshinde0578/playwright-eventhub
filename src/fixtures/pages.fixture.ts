import { test as base } from '@playwright/test';
import {
  AdminEventsPage,
  BookingDetailPage,
  BookingsPage,
  EventDetailPage,
  EventsPage,
  FileDownloadPage,
  FileUploadPage,
  HomePage,
  IframePage,
  LoginPage,
  RegisterPage,
} from '@/pages';

export interface PageFixtures {
  loginPage: LoginPage;
  registerPage: RegisterPage;
  homePage: HomePage;
  eventsPage: EventsPage;
  eventDetailPage: EventDetailPage;
  bookingsPage: BookingsPage;
  bookingDetailPage: BookingDetailPage;
  adminEventsPage: AdminEventsPage;
  fileUploadPage: FileUploadPage;
  fileDownloadPage: FileDownloadPage;
  iframePage: IframePage;
}

export const test = base.extend<PageFixtures>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  registerPage: async ({ page }, use) => use(new RegisterPage(page)),
  homePage: async ({ page }, use) => use(new HomePage(page)),
  eventsPage: async ({ page }, use) => use(new EventsPage(page)),
  eventDetailPage: async ({ page }, use) => use(new EventDetailPage(page)),
  bookingsPage: async ({ page }, use) => use(new BookingsPage(page)),
  bookingDetailPage: async ({ page }, use) => use(new BookingDetailPage(page)),
  adminEventsPage: async ({ page }, use) => use(new AdminEventsPage(page)),
  fileUploadPage: async ({ page }, use) => use(new FileUploadPage(page)),
  fileDownloadPage: async ({ page }, use) => use(new FileDownloadPage(page)),
  iframePage: async ({ page }, use) => use(new IframePage(page)),
});
