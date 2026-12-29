import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom, Observable } from 'rxjs';
import { appConfig } from '../../app.config';
import { AppError } from '../errors/app-error';
import { API_BASE_URL } from '../tokens/api-base-url';
import { EventTrashService } from './event-trash.service';

const URL = '/api/dashboard/events/trash';

describe('EventTrashService', () => {
  let service: EventTrashService;
  let backend: HttpTestingController;

  function setUp(baseUrl: string | null): void {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: baseUrl },
      ],
    });
    service = TestBed.inject(EventTrashService);
    backend = TestBed.inject(HttpTestingController);
    TestBed.tick();
  }

  afterEach(() => backend.verify());

  it.each<[string, string, string, () => Observable<void>]>([
    ['restores', 'POST', `${URL}/1/restore`, () => service.restore('1')],
    ['deletes for good', 'DELETE', `${URL}/1`, () => service.deleteForGood('1')],
  ])('%s an event, then reloads the trash', async (_, method, url, write) => {
    setUp('');
    backend.expectOne(URL).flush([]);
    await TestBed.inject(ApplicationRef).whenStable();
    const done = firstValueFrom(write());
    backend.expectOne({ method, url }).flush(null, { status: 204, statusText: 'No Content' });
    await done;
    TestBed.tick();
    backend.expectOne({ method: 'GET', url: URL }).flush([]);
  });

  it('sends nothing without a backend', async () => {
    setUp(null);
    for (const write of [service.restore('1'), service.deleteForGood('1')]) {
      const error = await firstValueFrom<unknown>(write).catch((e: unknown) => e);
      expect((error as AppError).code).toBe('BACKEND_UNAVAILABLE');
    }
  });
});
