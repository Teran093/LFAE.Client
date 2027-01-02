import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, RESPONSE_INIT } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { appConfig } from '../../../app.config';
import { API_BASE_URL } from '../../../core/tokens/api-base-url';
import { loadGsap } from '../../../shared/utils/gsap';
import { EventsPage } from './events-page';

const URL = '/api/events';
const EVENT = {
  slug: 'conference-2099',
  title: 'Conference 2099',
  summary: null,
  startDate: '2099-01-16',
  endDate: null,
  startTime: null,
  endTime: null,
  place: { church: null, venue: null, city: 'Porto', country: { code: 'PT', name: 'Portugal' } },
  registration: 'not_needed',
  registrationUrl: null,
  cover: null,
};

describe('EventsPage', () => {
  let fixture: ComponentFixture<EventsPage>;
  let page: HTMLElement;
  let backend: HttpTestingController;
  let response: ResponseInit;

  beforeAll(() => {
    // jsdom has none and GSAP asks for it; "no match" runs no animation
    window.matchMedia ??= () =>
      ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as never;
  });

  // The pages load GSAP by themselves: ending before it arrives is an error in Vitest
  afterAll(async () => {
    await loadGsap();
  });

  function open(apiBaseUrl: string | null = ''): void {
    response = {};
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: apiBaseUrl },
        { provide: RESPONSE_INIT, useValue: response },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(EventsPage);
    page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
    fixture.detectChanges();
  }

  it('lists the events of the API', async () => {
    open();
    expect(page.querySelector('[role="status"]')!.textContent).toContain('Loading the events');
    backend.expectOne(URL).flush([EVENT, { ...EVENT, slug: 'other' }]);
    await settle();
    const links = [...page.querySelectorAll('app-event-row h3 a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/events/conference-2099',
      '/events/other',
    ]);
  });

  it('points to Instagram and YouTube when there are none', async () => {
    open();
    backend.expectOne(URL).flush([]);
    await settle();
    expect(page.textContent).toContain('There are no events scheduled right now');
    expect(response.status).toBeUndefined();
  });

  it('does not say "no events" when the API fails, and tries again', async () => {
    open();
    backend.expectOne(URL).flush(null, { status: 500, statusText: 'Error' });
    await settle();
    expect(page.textContent).toContain("The events can't be shown right now");
    expect(page.textContent).not.toContain('no events scheduled');
    expect(response.status).toBe(503);

    [...page.querySelectorAll('button')]
      .find((button) => button.textContent!.includes('Try again'))!
      .click();
    TestBed.tick();
    backend.expectOne(URL).flush([EVENT]);
    await settle();
    expect(page.querySelectorAll('app-event-row')).toHaveLength(1);
  });

  it('offers no retry without a backend', async () => {
    open(null);
    await settle();
    expect(page.textContent).toContain("The events can't be shown right now");
    expect(page.textContent).not.toContain('Try again');
  });
});
