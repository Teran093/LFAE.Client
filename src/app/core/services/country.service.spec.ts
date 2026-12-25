import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { appConfig } from '../../app.config';
import { AppError } from '../errors/app-error';
import { CountryDetail, CountrySummary } from '../models/country';
import { API_BASE_URL } from '../tokens/api-base-url';
import { CountryService } from './country.service';

const URL = '/api/dashboard/countries';
const NAMES = [{ languageCode: 'en', name: 'Belgium' }];
const BELGIUM: CountrySummary = {
  code: 'BE',
  name: 'Belgium',
  translations: NAMES,
  churchCount: 0,
};
const BELGIUM_DETAIL: CountryDetail = { code: 'BE', translations: NAMES, usedBy: [] };

/** The service with the app's real HTTP setup and an API at this base URL (null: none). */
function setUp(baseUrl: string | null): {
  service: CountryService;
  backend: HttpTestingController;
} {
  TestBed.configureTestingModule({
    providers: [
      ...appConfig.providers,
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: baseUrl },
    ],
  });
  const service = TestBed.inject(CountryService);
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
  countries: CountrySummary[],
): Promise<{ service: CountryService; backend: HttpTestingController }> {
  const { service, backend } = setUp('');
  backend.expectOne(URL).flush(countries);
  await settle();
  return { service, backend };
}

describe('CountryService', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('loads every country', async () => {
    const { service } = await setUpLoaded([BELGIUM]);
    expect(service.countries.value()).toEqual([BELGIUM]);
  });

  it('adds a country, then reloads the list', async () => {
    const { service, backend } = await setUpLoaded([]);

    const created = firstValueFrom(service.create({ code: 'BE', translations: NAMES }));
    const request = backend.expectOne({ method: 'POST', url: URL });
    expect(request.request.body).toEqual({ code: 'BE', translations: NAMES });
    request.flush(BELGIUM_DETAIL, { status: 201, statusText: 'Created' });
    expect(await created).toEqual(BELGIUM_DETAIL);

    TestBed.tick();
    backend.expectOne({ method: 'GET', url: URL }).flush([BELGIUM]);
  });

  it('saves the names, then reloads the list', async () => {
    const { service, backend } = await setUpLoaded([BELGIUM]);

    const updated = firstValueFrom(service.update('BE', { translations: NAMES }));
    const request = backend.expectOne({ method: 'PUT', url: `${URL}/BE` });
    expect(request.request.body).toEqual({ translations: NAMES });
    request.flush(BELGIUM_DETAIL);
    expect(await updated).toEqual(BELGIUM_DETAIL);

    TestBed.tick();
    backend.expectOne({ method: 'GET', url: URL }).flush([BELGIUM]);
  });

  it('deletes a country, then reloads the list', async () => {
    const { service, backend } = await setUpLoaded([BELGIUM]);

    const deleted = firstValueFrom(service.delete('BE'));
    backend
      .expectOne({ method: 'DELETE', url: `${URL}/BE` })
      .flush(null, { status: 204, statusText: 'No Content' });
    await deleted;

    TestBed.tick();
    backend.expectOne({ method: 'GET', url: URL }).flush([]);
  });

  it('turns a refused delete into an AppError with its code, and keeps the list', async () => {
    const { service, backend } = await setUpLoaded([BELGIUM]);

    const deleted = firstValueFrom(service.delete('BE')).catch((e: unknown) => e);
    backend
      .expectOne(`${URL}/BE`)
      .flush(
        { status: 409, code: 'COUNTRY_IN_USE', detail: 'It has 1 church(es)' },
        { status: 409, statusText: 'Conflict' },
      );
    const error = await deleted;
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe('COUNTRY_IN_USE');

    TestBed.tick();
    backend.expectNone(URL);
  });

  it('loads the detail of whichever country is chosen, and nothing while none is', async () => {
    const { service, backend } = await setUpLoaded([BELGIUM]);
    const code = signal<string | undefined>(undefined);
    const detail = TestBed.runInInjectionContext(() => service.detailResource(code));

    TestBed.tick();
    backend.expectNone(`${URL}/BE`);

    code.set('BE');
    TestBed.tick();
    backend.expectOne(`${URL}/BE`).flush(BELGIUM_DETAIL);
    await settle();
    expect(detail.value()).toEqual(BELGIUM_DETAIL);
  });

  it('loads the codes that can still be added, once they are needed', async () => {
    const { service, backend } = await setUpLoaded([]);
    const needed = signal(false);
    const codes = TestBed.runInInjectionContext(() => service.availableCodesResource(needed));

    TestBed.tick();
    backend.expectNone(`${URL}/available`);

    needed.set(true);
    TestBed.tick();
    backend.expectOne(`${URL}/available`).flush(['AD', 'BE']);
    await settle();
    expect(codes.value()).toEqual(['AD', 'BE']);
  });

  it('sends nothing without a backend, and every write fails with BACKEND_UNAVAILABLE', async () => {
    const { service } = setUp(null);
    TestBed.runInInjectionContext(() => {
      service.detailResource(() => 'BE');
      service.availableCodesResource(() => true);
    });
    TestBed.tick();
    expect(service.countries.value()).toEqual([]);

    const writes = [
      service.create({ code: 'BE', translations: NAMES }),
      service.update('BE', { translations: NAMES }),
      service.delete('BE'),
    ];
    for (const write of writes) {
      const error = await firstValueFrom<unknown>(write).catch((e: unknown) => e);
      expect((error as AppError).code).toBe('BACKEND_UNAVAILABLE');
    }
  });
});
