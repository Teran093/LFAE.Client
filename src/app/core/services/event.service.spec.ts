import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PLATFORM_ID, REQUEST } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../tokens/api-base-url';
import { EventService } from './event.service';

const URL = '/api/events';

function event(slug: string, startDate: string, endDate: string | null = null, church?: string) {
  return { slug, startDate, endDate, place: { church: church ? { slug: church } : null } };
}

describe('EventService', () => {
  let service: EventService;
  let backend: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-16T12:00:00Z') });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** Starts the service as in the browser or on the server, answering this visitor's request. */
  function start(
    platform: 'browser' | 'server' = 'browser',
    request: Request | null = null,
    apiBaseUrl: string | null = '',
  ): HttpTestingController {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: apiBaseUrl },
        { provide: PLATFORM_ID, useValue: platform },
        { provide: REQUEST, useValue: request },
      ],
    });
    service = TestBed.inject(EventService);
    TestBed.tick();
    backend = TestBed.inject(HttpTestingController);
    return backend;
  }

  async function load(events: object[]): Promise<void> {
    start().expectOne(URL).flush(events);
    await vi.waitFor(() => expect(service.events.status()).toBe('resolved'));
  }

  const slugs = () => service.upcoming().map(({ slug }) => slug);

  it('asks for the events in the browser, and on the server for a visitor', () => {
    start('browser').expectOne(URL);
    TestBed.resetTestingModule();
    start('server', new Request('http://localhost/events')).expectOne(URL);
  });

  it('asks for nothing at build time, nor without a backend', () => {
    start('server').expectNone(URL);
    TestBed.resetTestingModule();
    start('browser', null, null).expectNone(URL);
  });

  it('has no events while they load and after an error', async () => {
    const request = start().expectOne(URL);
    expect(slugs()).toEqual([]);
    request.flush(null, { status: 500, statusText: 'Error' });
    await vi.waitFor(() => expect(service.events.status()).toBe('error'));
    expect(slugs()).toEqual([]);
  });

  it('leaves out the events that ended after the answer was kept', async () => {
    await load([
      event('over', '2027-01-15'),
      event('last-day', '2027-01-14', '2027-01-16'),
      event('today', '2027-01-16'),
    ]);
    expect(slugs()).toEqual(['last-day', 'today']);
    expect(service.isOver({ startDate: '2027-01-14', endDate: '2027-01-15' })).toBe(true);
  });

  it('drops an event in an open tab once its day ends in Lisbon, as the API does', async () => {
    await load([event('today', '2027-01-16')]);
    // Already the 17th in Madrid, still the 16th in Lisbon
    vi.setSystemTime(new Date('2027-01-16T23:30:00Z'));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(slugs()).toEqual(['today']);

    vi.setSystemTime(new Date('2027-01-17T00:01:00Z'));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(slugs()).toEqual([]);
  });

  it('gives the events of one church', async () => {
    await load([
      event('hall', '2027-02-01'),
      event('at-porto', '2027-02-02', null, 'porto'),
      event('at-madrid', '2027-02-03', null, 'madrid'),
    ]);
    expect(service.atChurch('porto').map(({ slug }) => slug)).toEqual(['at-porto']);
  });
});
