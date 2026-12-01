import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'dashboard',
    // TODO: protect the dashboard with an authGuard once there is a login
    // canActivate: [authGuard],
    loadChildren: () => import('./dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
  },
  // After 'dashboard': the public routes end with a '**' (404) route that would match it first
  { path: '', loadChildren: () => import('./public/public.routes').then((m) => m.PUBLIC_ROUTES) },
];
