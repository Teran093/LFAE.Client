import { ApplicationConfig, ErrorHandler, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withRouterConfig, withViewTransitions } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration, withHttpTransferCacheOptions } from '@angular/platform-browser';
import { GlobalErrorHandler } from './core/errors/global-error-handler';
import {
  provideHttpClient,
  withFetch,
  withInterceptors,
  withXsrfConfiguration,
} from '@angular/common/http';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      // Cross-fades between pages where the browser supports the View Transitions API
      withViewTransitions(),
      // After "back" and "Keep editing", the next "back" must not skip a page
      withRouterConfig({ canceledNavigationResolution: 'computed' }),
    ),
    provideClientHydration(
      // The browser reuses the answers the server got, instead of asking again. The API marks them
      // all as not cacheable, so this names the ones that are public and the same for everyone.
      withHttpTransferCacheOptions({
        includeNonCacheableRequests: true,
        filter: (request) => /\/api\/(churches|events)(\/|$)/.test(request.url),
      }),
    ),
    provideHttpClient(
      // fetch works natively on the Workers runtime, so SSR doesn't need the XHR polyfill
      withFetch(),
      // Errors travel back up the list: errorInterceptor turns them into AppErrors first
      withInterceptors([authInterceptor, errorInterceptor]),
      // The names Spring Security's CSRF protection uses (Angular's defaults, written out on purpose)
      withXsrfConfiguration({ cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN' }),
    ),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
  ],
};
