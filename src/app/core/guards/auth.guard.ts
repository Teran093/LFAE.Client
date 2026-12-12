import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * Lets only signed-in users into the dashboard. It only decides what to show: the API checks
 * the session on every request. Others go to the login page and come back after signing in.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const loginPage = (error?: string) =>
    router.createUrlTree(['/dashboard/login'], error ? { queryParams: { error } } : {});

  // Already checked in this tab; if the session ends meanwhile, authInterceptor catches the 401
  if (auth.user()) {
    return true;
  }

  return auth.loadUser().pipe(
    map((user) => {
      if (!user) {
        auth.rememberReturnPath(state.url);
        return loginPage();
      }
      // Google always lands on /dashboard: send the person on to the page they had asked for
      const returnPath = auth.takeReturnPath();
      return returnPath && isDashboardHome(state.url) ? router.parseUrl(returnPath) : true;
    }),
    // API down or unreachable: say so on the login page rather than showing an empty dashboard
    catchError(() => of(loginPage('unavailable'))),
  );
};

function isDashboardHome(url: string): boolean {
  return url.split(/[?#]/)[0].replace(/\/+$/, '') === '/dashboard';
}
