import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpClient, HttpContext, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { authInterceptor } from './auth.interceptor';
import { errorInterceptor } from './error.interceptor';
import { AppError } from '../errors/app-error';
import { SKIP_AUTH_REDIRECT } from '../services/auth.service';

@Component({ template: '' })
class EmptyPage {}

const RETURN_PATH_KEY = 'lfae.dashboard.returnPath';

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'dashboard/events', component: EmptyPage },
          { path: 'dashboard/login', component: EmptyPage },
          { path: 'events', component: EmptyPage },
        ]),
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => backend.verify());

  /** Sends a request that the API answers with 401, and returns the error it fails with. */
  async function failWith401(context?: HttpContext): Promise<AppError> {
    const request = firstValueFrom(http.get('/api/dashboard/users', { context }));
    backend
      .expectOne('/api/dashboard/users')
      .flush({ code: 'UNAUTHORIZED' }, { status: 401, statusText: 'Unauthorized' });
    return request.then(
      () => {
        throw new Error('The request should have failed');
      },
      (error: AppError) => error,
    );
  }

  it('sends people whose session ended to the login page, and remembers their page', async () => {
    await router.navigateByUrl('/dashboard/events');
    const navigate = vi.spyOn(router, 'navigate');

    const error = await failWith401();

    expect(navigate).toHaveBeenCalledWith(['/dashboard/login'], {
      queryParams: { error: 'expired' },
    });
    expect(error.isHandled).toBe(true);
    expect(sessionStorage.getItem(RETURN_PATH_KEY)).toBe('/dashboard/events');
  });

  it('leaves alone requests whose caller handles the 401 itself', async () => {
    await router.navigateByUrl('/dashboard/events');
    const navigate = vi.spyOn(router, 'navigate');

    const error = await failWith401(new HttpContext().set(SKIP_AUTH_REDIRECT, true));

    expect(navigate).not.toHaveBeenCalled();
    expect(error.isHandled).toBe(false);
  });

  it('does nothing on public pages', async () => {
    await router.navigateByUrl('/events');
    const navigate = vi.spyOn(router, 'navigate');

    await failWith401();

    expect(navigate).not.toHaveBeenCalled();
  });
});
