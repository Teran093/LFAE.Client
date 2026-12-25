import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { appConfig } from '../../app.config';
import { AppError } from '../errors/app-error';
import { MeetingTypeDetail, MeetingTypeRequest, MeetingTypeSummary } from '../models/meeting-type';
import { API_BASE_URL } from '../tokens/api-base-url';
import { MeetingTypeService } from './meeting-type.service';

const URL = '/api/dashboard/meeting-types';
const PRAYER: MeetingTypeSummary = { id: '7', name: 'Prayer', churchCount: 0 };
const REQUEST: MeetingTypeRequest = { translations: [{ languageCode: 'en', name: 'Prayer' }] };
const PRAYER_DETAIL: MeetingTypeDetail = { id: '7', ...REQUEST, usedBy: [] };

/** The service with the app's real HTTP setup and an API at this base URL (null: none). */
function setUp(baseUrl: string | null): {
  service: MeetingTypeService;
  backend: HttpTestingController;
} {
  TestBed.configureTestingModule({
    providers: [
      ...appConfig.providers,
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: baseUrl },
    ],
  });
  const service = TestBed.inject(MeetingTypeService);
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
  list: MeetingTypeSummary[],
): Promise<{ service: MeetingTypeService; backend: HttpTestingController }> {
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

describe('MeetingTypeService', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('loads every meeting type', async () => {
    const { service } = await setUpLoaded([PRAYER]);
    expect(service.meetingTypes.value()).toEqual([PRAYER]);
  });

  it('adds a type, then reloads the list', async () => {
    const { service, backend } = await setUpLoaded([]);

    const created = firstValueFrom(service.create(REQUEST));
    const request = backend.expectOne({ method: 'POST', url: URL });
    expect(request.request.body).toEqual(REQUEST);
    request.flush(PRAYER_DETAIL, { status: 201, statusText: 'Created' });
    expect(await created).toEqual(PRAYER_DETAIL);

    expectReload(backend);
  });

  it('saves the names, then reloads the list', async () => {
    const { service, backend } = await setUpLoaded([PRAYER]);

    const updated = firstValueFrom(service.update('7', REQUEST));
    const request = backend.expectOne({ method: 'PUT', url: `${URL}/7` });
    expect(request.request.body).toEqual(REQUEST);
    request.flush(PRAYER_DETAIL);
    expect(await updated).toEqual(PRAYER_DETAIL);

    expectReload(backend);
  });

  it('replaces a type with another, then reloads the list', async () => {
    const { service, backend } = await setUpLoaded([PRAYER]);

    const replaced = firstValueFrom(service.replace('7', '8'));
    const request = backend.expectOne({ method: 'POST', url: `${URL}/7/replace` });
    expect(request.request.body).toEqual({ replacementId: '8' });
    request.flush(null, { status: 204, statusText: 'No Content' });
    await replaced;

    expectReload(backend);
  });

  it('deletes a type, then reloads the list', async () => {
    const { service, backend } = await setUpLoaded([PRAYER]);

    const deleted = firstValueFrom(service.delete('7'));
    backend
      .expectOne({ method: 'DELETE', url: `${URL}/7` })
      .flush(null, { status: 204, statusText: 'No Content' });
    await deleted;

    expectReload(backend);
  });

  it('turns a refused delete into an AppError with its code, and keeps the list', async () => {
    const { service, backend } = await setUpLoaded([PRAYER]);

    const deleted = firstValueFrom<unknown>(service.delete('7')).catch((e: unknown) => e);
    backend
      .expectOne(`${URL}/7`)
      .flush(
        { status: 409, code: 'MEETING_TYPE_IN_USE', detail: 'Used by 1 church(es)' },
        { status: 409, statusText: 'Conflict' },
      );
    expect(((await deleted) as AppError).code).toBe('MEETING_TYPE_IN_USE');

    TestBed.tick();
    backend.expectNone(URL);
  });

  it('loads the detail of whichever type is chosen, and nothing while none is', async () => {
    const { service, backend } = await setUpLoaded([PRAYER]);
    const id = signal<string | undefined>(undefined);
    const detail = TestBed.runInInjectionContext(() => service.detailResource(id));

    TestBed.tick();
    backend.expectNone(`${URL}/7`);

    id.set('7');
    TestBed.tick();
    backend.expectOne(`${URL}/7`).flush(PRAYER_DETAIL);
    await settle();
    expect(detail.value()).toEqual(PRAYER_DETAIL);
  });

  it('sends nothing without a backend, and every write fails with BACKEND_UNAVAILABLE', async () => {
    const { service } = setUp(null);
    TestBed.runInInjectionContext(() => service.detailResource(() => '7'));
    TestBed.tick();
    expect(service.meetingTypes.value()).toEqual([]);

    const writes = [
      service.create(REQUEST),
      service.update('7', REQUEST),
      service.replace('7', '8'),
      service.delete('7'),
    ];
    for (const write of writes) {
      const error = await firstValueFrom<unknown>(write).catch((e: unknown) => e);
      expect((error as AppError).code).toBe('BACKEND_UNAVAILABLE');
    }
  });
});
