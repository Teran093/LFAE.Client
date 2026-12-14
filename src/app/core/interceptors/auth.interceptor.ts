import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AppError } from '../errors/app-error';
import { AuthService, SKIP_AUTH_REDIRECT } from '../services/auth.service';

/**
 * When the session ends while someone uses the dashboard (the API answers 401), sends them to
 * the login page and remembers the page they were on. Must run before errorInterceptor in the
 * list, so the error it sees is already an AppError.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof AppError &&
        error.httpStatus === 401 &&
        !req.context.get(SKIP_AUTH_REDIRECT) &&
        isSignedInDashboardPage(router.url)
      ) {
        // The login page tells the person what happened: no second message
        error.markAsHandled();
        auth.clearUser();
        auth.rememberReturnPath(router.url);
        void router.navigate(['/dashboard/login'], { queryParams: { error: 'expired' } });
      }
      return throwError(() => error);
    }),
  );
};

/** Public pages never need a session, so a 401 there isn't about signing in. */
function isSignedInDashboardPage(url: string): boolean {
  const isLoginPage = isPageOrBelow(url, '/dashboard/login');
  return isPageOrBelow(url, '/dashboard') && !isLoginPage;
}

/**
 * Whether `url` is `page` itself, with a query or hash, or a page below it.
 * E.g. for "/dashboard": "/dashboard", "/dashboard?x=1" and "/dashboard/users" are; "/dashboards" isn't.
 */
function isPageOrBelow(url: string, page: string): boolean {
  if (url === page) {
    return true;
  }
  const nextChar = url.charAt(page.length);
  return url.startsWith(page) && (nextChar === '/' || nextChar === '?' || nextChar === '#');
}
