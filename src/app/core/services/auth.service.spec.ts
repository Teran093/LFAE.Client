import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { appConfig } from '../../app.config';
import { AuthService } from './auth.service';
import { API_BASE_URL } from '../tokens/api-base-url';

describe('AuthService', () => {
  let auth: AuthService;
  let backend: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      // The app's real HTTP setup, so the test also checks the XSRF settings Spring expects
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '' },
      ],
    });
    auth = TestBed.inject(AuthService);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    backend.verify();
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  });

  it('signs out on the server, sending the CSRF token Spring Security checks', async () => {
    document.cookie = 'XSRF-TOKEN=test-token; path=/';
    const loadUser = firstValueFrom(auth.loadUser());
    backend
      .expectOne('/api/me')
      .flush({ id: '1', email: 'a@example.com', displayName: 'A', role: 'owner' });
    await loadUser;
    sessionStorage.setItem('lfae.dashboard.returnPath', '/dashboard/events');

    const logout = firstValueFrom(auth.logout(), { defaultValue: undefined });
    const request = backend.expectOne('/api/logout');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('X-XSRF-TOKEN')).toBe('test-token');
    request.flush(null, { status: 204, statusText: 'No Content' });
    await logout;

    expect(auth.user()).toBeNull();
    // The next person to sign in in this tab must not land on the previous person's page
    expect(sessionStorage.getItem('lfae.dashboard.returnPath')).toBeNull();
  });

  it('keeps the user when signing out fails, so they can try again', async () => {
    const loadUser = firstValueFrom(auth.loadUser());
    backend
      .expectOne('/api/me')
      .flush({ id: '1', email: 'a@example.com', displayName: 'A', role: 'owner' });
    await loadUser;

    const logout = firstValueFrom(auth.logout());
    backend.expectOne('/api/logout').flush(null, { status: 0, statusText: 'Network error' });

    await expect(logout).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    expect(auth.user()?.displayName).toBe('A');
  });
});
