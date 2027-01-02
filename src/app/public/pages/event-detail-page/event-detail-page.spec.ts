import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, RESPONSE_INIT } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, ParamMap } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { appConfig } from '../../../app.config';
import { API_BASE_URL } from '../../../core/tokens/api-base-url';
import { loadGsap } from '../../../shared/utils/gsap';
import { EventDetailPage } from './event-detail-page';

const LIST = '/api/events';
const PLACE = {
  church: null,
  venue: 'Hotel Example',
  address: 'Rua X 1',
  city: 'Porto',
  country: { code: 'PT', name: 'Portugal' },
  latitude: 41.1,
  longitude: -8.6,
};
const EVENT = {
  slug: 'conference-2027',
  title: 'Conference 2027',
  summary: 'Three days together.',
  startDate: '2027-01-16',
  endDate: null as string | null,
  startTime: '19:00',
  endTime: null,
  place: PLACE,
  registration: 'open',
  registrationUrl: 'https://forms.example.org/1',
  cover: null as object | null,
};
const COVER = {
  url: 'https://images.example.org/cover.webp',
  width: 1200,
  height: 800,
  alt: 'People singing',
  caption: null,
  framing: { focusX: 20, focusY: 30, zoom: 1.5 },
};
/** With a cover, unlike the other: moving between them changes which images load first. */
const OTHER = { ...EVENT, slug: 'other', title: 'Other event', cover: COVER };

describe('EventDetailPage', () => {
  let fixture: ComponentFixture<EventDetailPage>;
  let page: HTMLElement;
  let backend: HttpTestingController;
  let response: ResponseInit;
  let params: BehaviorSubject<ParamMap>;

  beforeAll(() => {
    // jsdom has none and GSAP asks for it; "no match" runs no animation
    window.matchMedia ??= () =>
      ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as never;
  });

  // The pages load GSAP by themselves: ending before it arrives is an error in Vitest
  afterAll(async () => {
    await loadGsap();
  });

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-10T12:00:00Z') });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function open(slug: string): void {
    response = {};
    params = new BehaviorSubject(convertToParamMap({ slug }));
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '' },
        { provide: RESPONSE_INIT, useValue: response },
        { provide: ActivatedRoute, useValue: { paramMap: params } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(EventDetailPage);
    page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
    fixture.detectChanges();
  }

  async function setUp(changes: object = {}): Promise<void> {
    open('conference-2027');
    backend.expectOne(LIST).flush([EVENT, OTHER]);
    backend
      .expectOne(`${LIST}/conference-2027`)
      .flush({ ...EVENT, description: ['First.', 'Second.'], ...changes });
    await settle();
  }

  function text(element: Element = page): string {
    return element.textContent!.replace(/\s+/g, ' ').trim();
  }

  const header = () => page.querySelector('app-page-header')!;
  const registerLinks = () => page.querySelectorAll('a[href="https://forms.example.org/1"]');

  it('says what, when and where it is', async () => {
    await setUp();
    expect(text(page.querySelector('h1')!)).toBe('Conference 2027');
    expect(text(header())).toContain('Three days together.');
    expect(text(header())).toContain('16 January 2027');
    expect(text(header())).toContain('Saturday at 19:00');
    const facts = text(page.querySelector('dl')!);
    expect(facts).toContain('Hotel Example');
    expect(facts).toContain('Rua X 1');
    expect(facts).toContain('Porto, Portugal');
    expect(text()).toContain('First.');
    expect(TestBed.inject(Title).getTitle()).toBe('Conference 2027 | Life For All Europe');
  });

  it('shows the cover as framed in the dashboard', async () => {
    await setUp({ cover: COVER });
    const image = header().querySelector<HTMLImageElement>('img[alt="People singing"]')!;
    expect(image.style.objectPosition).toBe('20% 30%');
  });

  it('shows a poster whole beside the text, not behind it', async () => {
    await setUp({ cover: { ...COVER, width: 1080, height: 1350 } });
    const images = header().querySelectorAll<HTMLImageElement>('img[alt="People singing"]');
    expect(images).toHaveLength(1);
    const box = images[0].closest<HTMLElement>('.header-poster')!;
    expect(box.style.getPropertyValue('--ratio')).toBe('0.8');
    expect(box.querySelector('h1')).toBeNull();
  });

  it('shows the street map of the church where it takes place', async () => {
    const church = { slug: 'madrid', name: 'Church in Madrid' };
    const position = { latitude: 40.461296, longitude: -3.702508 };
    await setUp({ place: { ...PLACE, ...position, venue: null, church } });
    const map = page.querySelector('img[src*="/images/churches/maps/"]')!;
    expect(map.getAttribute('src')).toBe('/images/churches/maps/madrid.webp');
  });

  it('shows no street map for a place of its own', async () => {
    await setUp();
    expect(page.querySelector('app-street-map')).toBeNull();
  });

  it('links to the church where it takes place', async () => {
    await setUp({
      place: { ...PLACE, venue: null, church: { slug: 'porto', name: 'Church in Porto' } },
    });
    expect(text(page.querySelector('a[href="/churches/porto"]')!)).toBe('Church in Porto');
  });

  it('gives directions only when the place is known', async () => {
    await setUp({ place: { ...PLACE, venue: null, address: null } });
    expect(page.querySelector('a[href*="maps"]')).toBeNull();
  });

  it('links to the form while registration is open', async () => {
    await setUp();
    expect(header().querySelector('a[href="https://forms.example.org/1"]')).not.toBeNull();
    expect(text(page.querySelector('dl')!)).toMatch(/Registration Open/);
  });

  it.each([
    ['not_needed', 'Not needed'],
    ['coming_soon', 'Coming soon'],
    ['closed', 'Closed'],
  ])('without a form (%s) it gives directions first', async (registration, label) => {
    await setUp({ registration, registrationUrl: null });
    expect(registerLinks()).toHaveLength(0);
    expect(header().querySelector('a[href*="google.com/maps"]')).not.toBeNull();
    expect(text(page.querySelector('dl')!)).toContain(`Registration ${label}`);
  });

  it('shows the not-found page, with its 404, for an event that is not there', async () => {
    open('nope');
    backend.expectOne(LIST).flush([EVENT]);
    backend
      .expectOne(`${LIST}/nope`)
      .flush({ code: 'RESOURCE_NOT_FOUND' }, { status: 404, statusText: 'Not Found' });
    await settle();
    expect(page.querySelector('app-not-found-page')).not.toBeNull();
    expect(response.status).toBe(404);
  });

  // The Worker may keep an answer for a day
  it('does the same for an event that ended after its answer was kept', async () => {
    await setUp({ startDate: '2027-01-09' });
    expect(page.querySelector('app-not-found-page')).not.toBeNull();
    expect(response.status).toBe(404);
    expect(TestBed.inject(Title).getTitle()).toBe('Page not found | Life For All Europe');
  });

  it('does not say "not found" when the API fails, and tries again', async () => {
    open('conference-2027');
    backend.expectOne(LIST).flush([EVENT]);
    backend.expectOne(`${LIST}/conference-2027`).flush(null, { status: 500, statusText: 'Error' });
    await settle();
    expect(page.querySelector('app-not-found-page')).toBeNull();
    expect(text()).toContain("This event can't be shown right now");
    expect(response.status).toBe(503);

    [...page.querySelectorAll('button')].find((b) => text(b) === 'Try again')!.click();
    TestBed.tick();
    backend.expectOne(`${LIST}/conference-2027`).flush({ ...EVENT, description: [] });
    await settle();
    expect(text(page.querySelector('h1')!)).toBe('Conference 2027');
  });

  it('shows what the list knows at once when moving to another event', async () => {
    await setUp();
    params.next(convertToParamMap({ slug: 'other' }));
    TestBed.tick();
    fixture.detectChanges();
    expect(text(page.querySelector('h1')!)).toBe('Other event');
    expect(text()).not.toContain('First.');

    backend.expectOne(`${LIST}/other`).flush({ ...OTHER, description: ['About the other.'] });
    await settle();
    expect(text()).toContain('About the other.');
  });
});
