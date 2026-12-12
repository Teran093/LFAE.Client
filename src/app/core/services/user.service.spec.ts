import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { appConfig } from '../../app.config';
import { UserService } from './user.service';
import { API_BASE_URL } from '../tokens/api-base-url';
import { DashboardUser } from '../models/dashboard-user';
import { AppError } from '../errors/app-error';

const URL = '/api/dashboard/users';
const ANA: DashboardUser = {
  id: '6f1c2a54-0000-4000-8000-000000000001',
  email: 'ana@example.com',
  displayName: 'Ana',
  role: 'editor',
  active: true,
  linkedToGoogle: false,
  lastLoginAt: null,
  createdAt: '2026-12-01T10:00:00Z',
};

/** The service with the app's real HTTP setup and an API at this base URL (null: none). */
function setUp(baseUrl: string | null): { service: UserService; backend: HttpTestingController } {
  TestBed.configureTestingModule({
    providers: [
      ...appConfig.providers,
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: baseUrl },
    ],
  });
  const service = TestBed.inject(UserService);
  // httpResource sends its request when change detection runs, not when it's created
  TestBed.tick();
  return { service, backend: TestBed.inject(HttpTestingController) };
}

describe('UserService', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('loads every user', async () => {
    const { service, backend } = setUp('');
    backend.expectOne(URL).flush([ANA]);
    await TestBed.inject(ApplicationRef).whenStable();
    expect(service.users.value()).toEqual([ANA]);
  });

  it('adds a user, then reloads the list', async () => {
    const { service, backend } = setUp('');
    backend.expectOne(URL).flush([]);
    // reload() does nothing while the resource is still loading
    await TestBed.inject(ApplicationRef).whenStable();

    const created = firstValueFrom(
      service.create({ email: ANA.email, displayName: ANA.displayName, role: ANA.role }),
    );
    const request = backend.expectOne({ method: 'POST', url: URL });
    expect(request.request.body).toEqual({ email: ANA.email, displayName: 'Ana', role: 'editor' });
    request.flush(ANA, { status: 201, statusText: 'Created' });
    expect(await created).toEqual(ANA);

    TestBed.tick();
    backend.expectOne({ method: 'GET', url: URL }).flush([ANA]);
  });

  it('sends only the fields that change', async () => {
    const { service, backend } = setUp('');
    backend.expectOne(URL).flush([ANA]);
    await TestBed.inject(ApplicationRef).whenStable();

    const updated = firstValueFrom(service.update(ANA.id, { active: false }));
    const request = backend.expectOne({ method: 'PATCH', url: `${URL}/${ANA.id}` });
    expect(request.request.body).toEqual({ active: false });
    request.flush({ ...ANA, active: false });
    await updated;

    TestBed.tick();
    backend.expectOne({ method: 'GET', url: URL }).flush([{ ...ANA, active: false }]);
  });

  it('turns a rule the API refuses into an AppError with its code', async () => {
    const { service, backend } = setUp('');
    backend.expectOne(URL).flush([ANA]);

    const updated = firstValueFrom(service.update(ANA.id, { active: false }));
    backend
      .expectOne(`${URL}/${ANA.id}`)
      .flush(
        { status: 409, code: 'LAST_ACTIVE_OWNER', detail: 'At least one active owner' },
        { status: 409, statusText: 'Conflict' },
      );
    const error = await updated.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe('LAST_ACTIVE_OWNER');
  });

  it('sends nothing without a backend, and writes fail with BACKEND_UNAVAILABLE', async () => {
    const { service } = setUp(null);
    expect(service.users.value()).toEqual([]);
    const error = await firstValueFrom(service.revokeSessions(ANA.id)).catch((e: unknown) => e);
    expect((error as AppError).code).toBe('BACKEND_UNAVAILABLE');
  });
});
