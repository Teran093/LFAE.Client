import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom, Observable } from 'rxjs';
import { appConfig } from '../../app.config';
import { AppError } from '../errors/app-error';
import { EventRequest, EventSlugSource } from '../models/dashboard-event';
import { API_BASE_URL } from '../tokens/api-base-url';
import { DashboardEventService } from './dashboard-event.service';

const URL = '/api/dashboard/events';
const DAYS = { startDate: '2027-07-05', endDate: null };
const REQUEST = { slug: 'conference' } as EventRequest;

describe('DashboardEventService', () => {
  let service: DashboardEventService;
  let backend: HttpTestingController;

  async function setUp(baseUrl: string | null = ''): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: baseUrl },
      ],
    });
    service = TestBed.inject(DashboardEventService);
    backend = TestBed.inject(HttpTestingController);
    TestBed.tick();
    if (baseUrl !== null) {
      backend.expectOne(URL).flush([]);
    }
    await TestBed.inject(ApplicationRef).whenStable();
  }

  afterEach(() => backend.verify());

  it.each<[string, string, string, unknown, () => Observable<unknown>]>([
    ['adds', 'POST', URL, REQUEST, () => service.create(REQUEST)],
    ['saves', 'PUT', `${URL}/1`, REQUEST, () => service.update('1', REQUEST)],
    [
      'publishes',
      'PUT',
      `${URL}/1/published`,
      { published: true },
      () => service.setPublished('1', true),
    ],
    ['duplicates', 'POST', `${URL}/1/duplicate`, DAYS, () => service.duplicate('1', DAYS)],
    ['moves to the trash', 'DELETE', `${URL}/1`, null, () => service.moveToTrash('1')],
  ])('%s an event, then reloads the list', async (_, method, url, body, write) => {
    await setUp();
    const done = firstValueFrom(write());
    const request = backend.expectOne({ method, url });
    expect(request.request.body).toEqual(body);
    request.flush({ id: '1' });
    await done;
    TestBed.tick();
    backend.expectOne({ method: 'GET', url: URL }).flush([]);
  });

  it('asks for a slug only once there is a title, with the year when it is known', async () => {
    await setUp();
    const typed = signal<EventSlugSource | undefined>(undefined);
    TestBed.runInInjectionContext(() => service.slugSuggestionResource(typed));
    TestBed.tick();
    backend.expectNone((request) => request.url.includes('slug-suggestion'));

    typed.set({ title: 'Conference', year: null });
    TestBed.tick();
    backend.expectOne(`${URL}/slug-suggestion?title=Conference`).flush({ slug: 'conference' });
    typed.set({ title: 'Conference', year: 2027 });
    TestBed.tick();
    backend.expectOne(`${URL}/slug-suggestion?title=Conference&year=2027`).flush({ slug: null });
  });

  it('refuses to write without a backend', async () => {
    await setUp(null);
    const error = await firstValueFrom(service.create(REQUEST)).catch((e: unknown) => e);
    expect((error as AppError).code).toBe('BACKEND_UNAVAILABLE');
  });
});
