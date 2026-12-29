import { Routes } from '@angular/router';
import { DashboardLayout } from './layout/dashboard-layout/dashboard-layout';
import { authGuard } from '../core/guards/auth.guard';
import { roleGuard } from '../core/guards/role.guard';
import { unsavedChangesGuard } from '../core/guards/unsaved-changes.guard';
import { UserRole } from '../core/models/current-user';

/**
 * A section that isn't built yet: a stand-in page with the section's name.
 * `roles`: who may open it (see roleGuard); every signed-in user when left out.
 */
function comingSoon(path: string, heading: string, roles?: UserRole[]): Routes[number] {
  const route: Routes[number] = {
    path: path,
    loadComponent: () =>
      import('./pages/dashboard-coming-soon-page/dashboard-coming-soon-page').then(
        (m) => m.DashboardComingSoonPage,
      ),
    data: { heading: heading, roles: roles },
    title: `${heading} • Dashboard | LFAE`,
  };
  if (roles) {
    route.canActivate = [roleGuard];
  }
  return route;
}

// TODO: i18n (titles and headings)
export const DASHBOARD_ROUTES: Routes = [
  // Outside the layout and its guard: it's where signed-out people are sent
  {
    path: 'login',
    loadComponent: () => import('./pages/login-page/login-page').then((m) => m.LoginPage),
    title: 'Sign in • Dashboard | LFAE',
  },
  {
    path: '',
    component: DashboardLayout,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/dashboard-home-page/dashboard-home-page').then(
            (m) => m.DashboardHomePage,
          ),
        title: 'Home • Dashboard | LFAE',
      },
      {
        path: 'languages',
        loadComponent: () =>
          import('./pages/dashboard-languages-page/dashboard-languages-page').then(
            (m) => m.DashboardLanguagesPage,
          ),
        title: 'Languages and countries • Dashboard | LFAE',
      },
      {
        path: 'events',
        loadComponent: () =>
          import('./pages/dashboard-events-page/dashboard-events-page').then(
            (m) => m.DashboardEventsPage,
          ),
        title: 'Events • Dashboard | LFAE',
      },
      {
        path: 'events/new',
        loadComponent: () =>
          import('./pages/dashboard-event-page/dashboard-event-page').then(
            (m) => m.DashboardEventPage,
          ),
        title: 'New event • Dashboard | LFAE',
        canDeactivate: [unsavedChangesGuard],
      },
      {
        path: 'events/trash',
        loadComponent: () =>
          import('./pages/dashboard-events-trash-page/dashboard-events-trash-page').then(
            (m) => m.DashboardEventsTrashPage,
          ),
        title: 'Trash • Dashboard | LFAE',
        data: { roles: ['owner'] },
        canActivate: [roleGuard],
      },
      // After the two above, or it would take "new" and "trash" for ids
      {
        path: 'events/:id',
        loadComponent: () =>
          import('./pages/dashboard-event-page/dashboard-event-page').then(
            (m) => m.DashboardEventPage,
          ),
        title: 'Event • Dashboard | LFAE',
        canDeactivate: [unsavedChangesGuard],
      },
      {
        path: 'churches',
        loadComponent: () =>
          import('./pages/dashboard-churches-page/dashboard-churches-page').then(
            (m) => m.DashboardChurchesPage,
          ),
        title: 'Churches • Dashboard | LFAE',
      },
      {
        path: 'churches/new',
        loadComponent: () =>
          import('./pages/dashboard-church-page/dashboard-church-page').then(
            (m) => m.DashboardChurchPage,
          ),
        title: 'New church • Dashboard | LFAE',
        data: { roles: ['owner', 'editor'] },
        canActivate: [roleGuard],
        canDeactivate: [unsavedChangesGuard],
      },
      {
        path: 'churches/trash',
        loadComponent: () =>
          import('./pages/dashboard-churches-trash-page/dashboard-churches-trash-page').then(
            (m) => m.DashboardChurchesTrashPage,
          ),
        title: 'Trash • Dashboard | LFAE',
        data: { roles: ['owner'] },
        canActivate: [roleGuard],
      },
      // After the two above, or it would take "new" and "trash" for ids
      {
        path: 'churches/:id',
        loadComponent: () =>
          import('./pages/dashboard-church-page/dashboard-church-page').then(
            (m) => m.DashboardChurchPage,
          ),
        title: 'Church • Dashboard | LFAE',
        canDeactivate: [unsavedChangesGuard],
      },
      comingSoon('invitation-letters', 'Invitation letters'),
      {
        path: 'meeting-types',
        loadComponent: () =>
          import('./pages/dashboard-meeting-types-page/dashboard-meeting-types-page').then(
            (m) => m.DashboardMeetingTypesPage,
          ),
        title: 'Meeting types • Dashboard | LFAE',
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./pages/dashboard-users-page/dashboard-users-page').then(
            (m) => m.DashboardUsersPage,
          ),
        title: 'Users • Dashboard | LFAE',
        data: { roles: ['owner'] },
        canActivate: [roleGuard],
      },
      {
        path: 'activity',
        loadComponent: () =>
          import('./pages/dashboard-activity-page/dashboard-activity-page').then(
            (m) => m.DashboardActivityPage,
          ),
        title: 'Activity • Dashboard | LFAE',
        data: { roles: ['owner'] },
        canActivate: [roleGuard],
      },

      // Dev-only playground to try the shared components; not part of the product
      {
        path: 'demo',
        loadComponent: () => import('./pages/demo/demo').then((m) => m.Demo),
        title: 'Demo • Dashboard | LFAE',
      },

      // Must stay last: without it, unknown /dashboard/... URLs fall through to the
      // public '**' route and show the public 404 with the public navbar
      {
        path: '**',
        loadComponent: () =>
          import('./pages/dashboard-not-found-page/dashboard-not-found-page').then(
            (m) => m.DashboardNotFoundPage,
          ),
        title: 'Page not found • Dashboard | LFAE',
      },
    ],
  },
];
