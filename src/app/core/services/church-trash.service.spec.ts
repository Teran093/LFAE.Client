import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { appConfig } from '../../app.config';
import { AppError } from '../errors/app-error';
import { TrashedChurch } from '../models/dashboard-church';
import { API_BASE_URL } from '../tokens/api-base-url';
import { ChurchTrashService } from './church-trash.service';

const URL = '/api/dashboard/churches/trash';
const MADRID: TrashedChurch = {
  id: '1',
  slug: 'madrid',
  name: 'Church in Madrid',
  city: 'Madrid',
  country: { code: 'ES', name: 'Spain' },
  deletedAt: '2026-12-20T10:00:00Z',
  deletedByName: 'Ana',
  purgeAt: '2027-03-20T10:00:00Z',
};

/** The service with the app's real HTTP setup and an API at this base URL (null: none). */
function setUp(baseUrl: string | null): {
  service: ChurchTrashService;
  backend: HttpTestingController;
} {
  TestBed.configureTestingModule({
    providers: [
      ...appConfig.providers,
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: baseUrl },
    ],
  });
  const service = TestBed.inject(ChurchTrashService);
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
  list: TrashedChurch[],
): Promise<{ service: ChurchTrashService; backend: HttpTestingController }> {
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

describe('ChurchTrashService', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('loads the churches in the trash', async () => {
    const { service } = await setUpLoaded([MADRID]);
    expect(service.churches.value()).toEqual([MADRID]);
  });

  it('restores a church, then reloads the trash', async () => {
    const { service, backend } = await setUpLoaded([MADRID]);

    const restored = firstValueFrom(service.restore('1'));
    backend
      .expectOne({ method: 'POST', url: `${URL}/1/restore` })
      .flush(null, { status: 204, statusText: 'No Content' });
    await restored;

    expectReload(backend);
  });

  it('deletes a church for good, then reloads the trash', async () => {
    const { service, backend } = await setUpLoaded([MADRID]);

    const deleted = firstValueFrom(service.deleteForGood('1'));
    backend
      .expectOne({ method: 'DELETE', url: `${URL}/1` })
      .flush(null, { status: 204, statusText: 'No Content' });
    await deleted;

    expectReload(backend);
  });

  it('sends nothing without a backend, and every write fails with BACKEND_UNAVAILABLE', async () => {
    const { service } = setUp(null);
    expect(service.churches.value()).toEqual([]);

    for (const write of [service.restore('1'), service.deleteForGood('1')]) {
      const error = await firstValueFrom<unknown>(write).catch((e: unknown) => e);
      expect((error as AppError).code).toBe('BACKEND_UNAVAILABLE');
    }
  });
});
