import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { firstValueFrom, isObservable, Observable, of } from 'rxjs';
import { authGuard } from './auth.guard';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { errorInterceptor } from '../interceptors/error.interceptor';
import { API_BASE_URL } from '../tokens/api-base-url';
import { CurrentUser } from '../models/current-user';

const USER: CurrentUser = {
  id: '6f1c2a54-0000-4000-8000-000000000001',
  email: 'volunteer@example.com',
  displayName: 'Volunteer',
  role: 'contributor',
};
const RETURN_PATH_KEY = 'lfae.dashboard.returnPath';

describe('authGuard', () => {
  let http: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '' },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => http.verify());

  /** Runs the guard for a URL; the caller answers the /api/me request before awaiting. */
  function runGuard(url: string): Promise<boolean | UrlTree> {
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    );
    const result$ = isObservable(result) ? result : of(result);
    return firstValueFrom(result$ as Observable<boolean | UrlTree>);
  }

  function answerMe(status: number, body: object | null = null): void {
    http.expectOne('/api/me').flush(body, { status, statusText: String(status) });
  }

  it('sends signed-out people to the login page and remembers the page they asked for', async () => {
    const result = runGuard('/dashboard/events?tab=past');
    answerMe(401, { code: 'UNAUTHORIZED' });

    expect(router.serializeUrl((await result) as UrlTree)).toBe('/dashboard/login');
    expect(sessionStorage.getItem(RETURN_PATH_KEY)).toBe('/dashboard/events?tab=past');
  });

  it('lets signed-in users in', async () => {
    const result = runGuard('/dashboard/demo');
    answerMe(200, USER);

    expect(await result).toBe(true);
  });

  it('sends people back to the page they asked for once Google lands them on /dashboard', async () => {
    sessionStorage.setItem(RETURN_PATH_KEY, '/dashboard/events?tab=past');

    const result = runGuard('/dashboard');
    answerMe(200, USER);

    expect(router.serializeUrl((await result) as UrlTree)).toBe('/dashboard/events?tab=past');
    expect(sessionStorage.getItem(RETURN_PATH_KEY)).toBeNull();
  });

  it('ignores a remembered path outside the dashboard', async () => {
    sessionStorage.setItem(RETURN_PATH_KEY, '//example.com/dashboard/events');

    const result = runGuard('/dashboard');
    answerMe(200, USER);

    expect(await result).toBe(true);
  });

  it('asks the API only once per tab', async () => {
    const first = runGuard('/dashboard');
    answerMe(200, USER);
    await first;

    expect(await runGuard('/dashboard/demo')).toBe(true);
    http.expectNone('/api/me');
  });

  it('explains on the login page when the API cannot be reached', async () => {
    const result = runGuard('/dashboard');
    answerMe(503, { code: 'INTERNAL_SERVER_ERROR' });

    expect(router.serializeUrl((await result) as UrlTree)).toBe(
      '/dashboard/login?error=unavailable',
    );
  });
});
