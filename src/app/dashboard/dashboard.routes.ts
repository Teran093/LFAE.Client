import { Routes } from '@angular/router';
import { DashboardLayout } from './layout/dashboard-layout/dashboard-layout';
import { authGuard } from '../core/guards/auth.guard';

/** A section that isn't built yet: a stand-in page with the section's name. */
function comingSoon(path: string, heading: string): Routes[number] {
  return {
    path,
    loadComponent: () =>
      import('./pages/dashboard-coming-soon-page/dashboard-coming-soon-page').then(
        (m) => m.DashboardComingSoonPage,
      ),
    data: { heading },
    title: `${heading} • Dashboard | LFAE`,
  };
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
      comingSoon('events', 'Events'),
      comingSoon('churches', 'Churches'),
      comingSoon('invitation-letters', 'Invitation letters'),
      comingSoon('users', 'Users'),
      comingSoon('activity', 'Activity'),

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
