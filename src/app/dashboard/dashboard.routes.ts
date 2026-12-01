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
      // Dev-only playground to try the shared components; not part of the product
      {
        path: 'demo',
        loadComponent: () => import('../dashboard/pages/demo/demo').then((m) => m.Demo),
        title: 'Demo • Dashboard | LFAE',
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
