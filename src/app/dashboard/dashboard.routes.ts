import { Routes } from '@angular/router';
import { DashboardLayout } from './layout/dashboard-layout/dashboard-layout';
import { authGuard } from '../core/guards/auth.guard';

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
