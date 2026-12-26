import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { appConfig } from '../../app.config';
import { AppError } from '../errors/app-error';
import {
  ChurchRequest,
  DashboardChurch,
  DashboardChurchSummary,
  SlugSource,
} from '../models/dashboard-church';
import { API_BASE_URL } from '../tokens/api-base-url';
import { DashboardChurchService } from './dashboard-church.service';

const URL = '/api/dashboard/churches';
const MADRID: DashboardChurchSummary = {
  id: '1',
  slug: 'madrid',
  type: 'church',
  name: 'Church in Madrid',
  city: 'Madrid',
  localizedCity: null,
  country: { code: 'ES', name: 'Spain' },
  updatedAt: '2026-12-20T10:00:00Z',
};
const REQUEST: ChurchRequest = {
  type: 'church',
  slug: 'madrid',
  countryCode: 'ES',
  city: 'Madrid',
  address: null,
  latitude: null,
  longitude: null,
  translations: [{ languageCode: 'en', name: 'Church in Madrid', city: null, description: null }],
  contact: null,
  meetings: [{ meetingTypeId: '7', weekday: 'sunday', startTime: '11:00' }],
  version: 3,
};
const MADRID_DETAIL: DashboardChurch = {
  ...REQUEST,
  id: '1',
  contact: null,
  cover: null,
  gallery: [],
  createdAt: '2026-12-20T10:00:00Z',
  updatedAt: '2026-12-20T10:00:00Z',
  version: 3,
};

/** The service with the app's real HTTP setup and an API at this base URL (null: none). */
function setUp(baseUrl: string | null): {
  service: DashboardChurchService;
  backend: HttpTestingController;
} {
  TestBed.configureTestingModule({
    providers: [
      ...appConfig.providers,
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: baseUrl },
    ],
  });
  const service = TestBed.inject(DashboardChurchService);
  // httpResource sends its request when change detection runs, not when it's created
  TestBed.tick();
  return { service, backend: TestBed.inject(HttpTestingController) };
}

/** Waits until every answered request has reached its resource. */
function settle(): Promise<void> {
  return TestBed.inject(ApplicationRef).whenStable();
}

/** The service with its list already loaded: reload() does nothing while it's still loading. */
async function setUpLoaded(
  list: DashboardChurchSummary[],
): Promise<{ service: DashboardChurchService; backend: HttpTestingController }> {
  const { service, backend } = setUp('');
  backend.expectOne(URL).flush(list);
  await settle();
  return { service, backend };
}

/** Checks that the list is asked for again after a write. */
function expectReload(backend: HttpTestingController): void {
  TestBed.tick();
  backend.expectOne({ method: 'GET', url: URL }).flush([]);
}

describe('DashboardChurchService', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('loads every church', async () => {
    const { service } = await setUpLoaded([MADRID]);
    expect(service.churches.value()).toEqual([MADRID]);
  });

  it('adds a church, then reloads the list', async () => {
    const { service, backend } = await setUpLoaded([]);

    const created = firstValueFrom(service.create(REQUEST));
    const request = backend.expectOne({ method: 'POST', url: URL });
    expect(request.request.body).toEqual(REQUEST);
    request.flush(MADRID_DETAIL, { status: 201, statusText: 'Created' });
    expect(await created).toEqual(MADRID_DETAIL);

    expectReload(backend);
  });

  it('saves a church, then reloads the list', async () => {
    const { service, backend } = await setUpLoaded([MADRID]);

    const updated = firstValueFrom(service.update('1', REQUEST));
    const request = backend.expectOne({ method: 'PUT', url: `${URL}/1` });
    expect(request.request.body).toEqual(REQUEST);
    request.flush(MADRID_DETAIL);
    expect(await updated).toEqual(MADRID_DETAIL);

    expectReload(backend);
  });

  it('moves a church to the trash, then reloads the list', async () => {
    const { service, backend } = await setUpLoaded([MADRID]);

    const moved = firstValueFrom(service.moveToTrash('1'));
    backend
      .expectOne({ method: 'DELETE', url: `${URL}/1` })
      .flush(null, { status: 204, statusText: 'No Content' });
    await moved;

    expectReload(backend);
  });

  it('turns a refused save into an AppError with its code, and keeps the list', async () => {
    const { service, backend } = await setUpLoaded([MADRID]);

    const updated = firstValueFrom<unknown>(service.update('1', REQUEST)).catch((e: unknown) => e);
    backend
      .expectOne(`${URL}/1`)
      .flush(
        { status: 409, code: 'CHURCH_SLUG_TAKEN', detail: 'Another church uses this slug' },
        { status: 409, statusText: 'Conflict' },
      );
    const error = await updated;
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe('CHURCH_SLUG_TAKEN');

    TestBed.tick();
    backend.expectNone(URL);
  });

  it('loads the detail of whichever church is chosen, and nothing while none is', async () => {
    const { service, backend } = await setUpLoaded([MADRID]);
    const id = signal<string | undefined>(undefined);
    const detail = TestBed.runInInjectionContext(() => service.detailResource(id));

    TestBed.tick();
    backend.expectNone(`${URL}/1`);

    id.set('1');
    TestBed.tick();
    backend.expectOne(`${URL}/1`).flush(MADRID_DETAIL);
    await settle();
    expect(detail.value()).toEqual(MADRID_DETAIL);
  });

  it('suggests a slug from what is typed, and asks for nothing before that', async () => {
    const { service, backend } = await setUpLoaded([]);
    const typed = signal<SlugSource | undefined>(undefined);
    const suggestion = TestBed.runInInjectionContext(() => service.slugSuggestionResource(typed));
    const isSuggestion = (request: { url: string }): boolean =>
      request.url === `${URL}/slug-suggestion`;

    TestBed.tick();
    backend.expectNone(isSuggestion);

    typed.set({ city: 'A Coruña', name: 'Church & friends' });
    TestBed.tick();
    const request = backend.expectOne(isSuggestion);
    expect(request.request.params.get('city')).toBe('A Coruña');
    expect(request.request.params.get('name')).toBe('Church & friends');
    request.flush({ slug: 'a-coruna' });
    await settle();
    expect(suggestion.value()).toEqual({ slug: 'a-coruna' });
  });

  it('sends nothing without a backend, and every write fails with BACKEND_UNAVAILABLE', async () => {
    const { service } = setUp(null);
    TestBed.runInInjectionContext(() => {
      service.detailResource(() => '1');
      service.slugSuggestionResource(() => ({ city: 'Madrid', name: '' }));
    });
    TestBed.tick();
    expect(service.churches.value()).toEqual([]);

    const writes = [
      service.create(REQUEST),
      service.update('1', REQUEST),
      service.moveToTrash('1'),
    ];
    for (const write of writes) {
      const error = await firstValueFrom<unknown>(write).catch((e: unknown) => e);
      expect((error as AppError).code).toBe('BACKEND_UNAVAILABLE');
    }
  });
});
