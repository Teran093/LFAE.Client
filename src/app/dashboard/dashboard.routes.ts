import { Routes } from '@angular/router';
import { DashboardLayout } from './layout/dashboard-layout/dashboard-layout';

export const DASHBOARD_ROUTES: Routes = [
  {
    path: '',
    component: DashboardLayout,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('../dashboard/pages/dashboard-home-page/dashboard-home-page').then(
            (m) => m.DashboardHomePage,
          ),
        title: 'Home • Dashboard | LFAE',
      },
      {
        path: 'events',
        loadComponent: () =>
          import('../dashboard/pages/events-page/events-page').then((m) => m.EventsPage),
        title: 'Events • Dashboard | LFAE',
      },
      {
        // Before 'events/:id', so "new" isn't read as an event id
        path: 'events/new',
        loadComponent: () =>
          import('../dashboard/pages/event-edit-page/event-edit-page').then((m) => m.EventEditPage),
        title: 'New event • Dashboard | LFAE',
      },
      {
        path: 'events/:id',
        loadComponent: () =>
          import('../dashboard/pages/event-edit-page/event-edit-page').then((m) => m.EventEditPage),
        title: 'Edit event • Dashboard | LFAE',
      },

      // Must stay last: without it, unknown /dashboard/... URLs fall through to the
      // public '**' route and show the public 404 with the public navbar
      {
        path: '**',
        loadComponent: () =>
          import('../dashboard/pages/dashboard-not-found-page/dashboard-not-found-page').then(
            (m) => m.DashboardNotFoundPage,
          ),
        title: 'Page not found • Dashboard | LFAE',
      },
    ],
  },
];
