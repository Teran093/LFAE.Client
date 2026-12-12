import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { appConfig } from '../../app.config';
import { ActivityService } from './activity.service';
import { API_BASE_URL } from '../tokens/api-base-url';
import { ActivityEntry } from '../models/activity';
import { Page } from '../models/page';

const URL = '/api/dashboard/activity';
const LINE: ActivityEntry = {
  id: 24,
  occurredAt: '2026-12-12T19:16:14Z',
  userId: '6f1c2a54-0000-4000-8000-000000000001',
  userDisplayName: 'Isaac',
  action: 'sessions_revoke',
  attemptedEmail: null,
  reason: null,
  targetType: 'user',
  targetId: '6f1c2a54-0000-4000-8000-000000000002',
  targetName: 'Ana',
};
const PAGE: Page<ActivityEntry> = {
  content: [LINE],
  page: 0,
  size: 50,
  totalElements: 1,
  totalPages: 1,
};

/** The service with the app's real HTTP setup and an API at this base URL (null: none). */
function setUp(baseUrl: string | null): {
  service: ActivityService;
  backend: HttpTestingController;
} {
  TestBed.configureTestingModule({
    providers: [
      ...appConfig.providers,
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: baseUrl },
    ],
  });
  const service = TestBed.inject(ActivityService);
  // httpResource sends its request when change detection runs, not when it's created
  TestBed.tick();
  return { service, backend: TestBed.inject(HttpTestingController) };
}

/** The one GET to the activity URL, whatever its parameters. */
function expectGet(backend: HttpTestingController): TestRequest {
  return backend.expectOne((request) => request.method === 'GET' && request.url === URL);
}

/** The request's parameters as a plain object, to compare them in one go. */
function params(request: TestRequest): Record<string, string | null> {
  const query = request.request.params;
  return Object.fromEntries(query.keys().map((key) => [key, query.get(key)]));
}

describe('ActivityService', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('loads the first page, without filters', async () => {
    const { service, backend } = setUp('');
    const request = expectGet(backend);
    expect(params(request)).toEqual({ page: '0', size: '50' });

    request.flush(PAGE);
    await TestBed.inject(ApplicationRef).whenStable();
    expect(service.entries.value()).toEqual(PAGE);
  });

  it('sends the filters set, but not the empty ones, from the first page', async () => {
    const { service, backend } = setUp('');
    expectGet(backend).flush(PAGE);
    service.setPage(2);
    TestBed.tick();
    expectGet(backend).flush(PAGE);

    service.setFilters({
      action: 'login_rejected',
      from: '2026-12-01T00:00:00Z',
      userId: '',
      targetType: undefined,
    });
    TestBed.tick();

    expect(params(expectGet(backend))).toEqual({
      action: 'login_rejected',
      from: '2026-12-01T00:00:00Z',
      page: '0',
      size: '50',
    });
  });

  it('keeps the filters when the page changes', async () => {
    const { service, backend } = setUp('');
    expectGet(backend).flush(PAGE);
    service.setFilters({ targetType: 'user' });
    TestBed.tick();
    expectGet(backend).flush(PAGE);

    service.setPage(1);
    TestBed.tick();

    expect(params(expectGet(backend))).toEqual({ targetType: 'user', page: '1', size: '50' });
    expect(service.query()).toEqual({ targetType: 'user', page: 1 });
  });

  it('sends nothing without a backend and shows an empty page', () => {
    const { service } = setUp(null);
    expect(service.entries.value().content).toEqual([]);
  });
});
