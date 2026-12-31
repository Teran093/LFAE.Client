import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, RESPONSE_INIT } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, ParamMap } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { appConfig } from '../../../app.config';
import { API_BASE_URL } from '../../../core/tokens/api-base-url';
import { loadGsap } from '../../../shared/utils/gsap';
import { ChurchDetailPage } from './church-detail-page';

const LIST = '/api/churches';
const MADRID = {
  slug: 'madrid',
  type: 'church',
  name: 'Church in Madrid',
  city: 'Madrid',
  country: { code: 'ES', name: 'Spain' },
  address: 'Calle de los Algodonales 40',
  latitude: 40.461228,
  longitude: -3.7024,
  meetings: [{ type: 'Service', weekday: 'sunday', startTime: '11:00' }],
  cover: null,
};
const EVENTS = '/api/events';
const EVENT = {
  slug: 'at-madrid',
  title: 'Conference',
  startDate: '2099-01-16',
  endDate: null,
  place: { church: { slug: 'madrid' }, city: 'Madrid', country: MADRID.country },
  registration: 'not_needed',
  cover: null,
};
const NO_EXTRAS = { description: [], contact: null, gallery: [] };

function photo(name: string, caption: string | null = null) {
  const url = `https://images.example.org/${name}.webp`;
  return { url, width: 1200, height: 800, alt: `Alt of ${name}`, caption };
}

/** With a cover, unlike Madrid: moving between them changes which images load first. */
const PORTO = {
  ...MADRID,
  slug: 'porto',
  name: 'Church in Porto',
  city: 'Porto',
  cover: photo('porto'),
};

describe('ChurchDetailPage', () => {
  let fixture: ComponentFixture<ChurchDetailPage>;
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
    fixture = TestBed.createComponent(ChurchDetailPage);
    page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
    fixture.detectChanges();
  }

  async function setUp(changes: object = {}, events: object[] = []): Promise<void> {
    open('madrid');
    backend.expectOne(EVENTS).flush(events);
    backend.expectOne(LIST).flush([MADRID, PORTO]);
    backend.expectOne(`${LIST}/madrid`).flush({ ...MADRID, ...NO_EXTRAS, ...changes });
    await settle();
  }

  function text(element: Element = page): string {
    return element.textContent!.replace(/\s+/g, ' ').trim();
  }

  function streetMap(): Element | null {
    return page.querySelector('img[src*="/images/churches/maps/"]');
  }

  it('shows the church, its meetings and the other churches', async () => {
    await setUp({ description: ['First.', 'Second.'] });
    expect(text(page.querySelector('h1')!)).toBe('Church in Madrid');
    expect(text()).toContain('Madrid, Spain');
    expect(page.querySelector('dl')!.textContent).toMatch(/Service\s*Sunday at 11:00/);
    expect(text()).toContain('First.');
    expect(TestBed.inject(Title).getTitle()).toBe('Church in Madrid | Life For All Europe');
    const others = [...page.querySelectorAll('nav[aria-labelledby="others-title"] li a')];
    expect(others.map((a) => a.getAttribute('href'))).toEqual(['/churches/porto']);
  });

  it('shows the cover in the header and the gallery with its captions', async () => {
    await setUp({
      cover: photo('cover'),
      gallery: [photo('one', 'Sunday service'), photo('two')],
    });
    expect(page.querySelector('app-page-header img[alt="Alt of cover"]')).not.toBeNull();
    const photos = [...page.querySelectorAll('[aria-labelledby="photos-title"] img')];
    expect(photos.map((img) => img.getAttribute('alt'))).toEqual(['Alt of one', 'Alt of two']);
    const captions = [...page.querySelectorAll('[aria-labelledby="photos-title"] figcaption')];
    expect(captions.map((caption) => text(caption))).toEqual(['Sunday service']);
  });

  it("shows the church's own contact, or only the ministry's", async () => {
    await setUp({ contact: { name: 'Ana', email: 'ana@example.org', phone: '+34 600 000 000' } });
    expect(text()).toContain('Ana');
    expect(page.querySelector('a[href="mailto:ana@example.org"]')).not.toBeNull();
    expect(page.querySelector('a[href="tel:+34600000000"]')).not.toBeNull();
    expect(page.querySelector('a[href="mailto:staff@lifeforall-europe.org"]')).toBeNull();
  });

  it("gives the ministry's email when the church has no contact", async () => {
    await setUp();
    expect(page.querySelector('a[href="mailto:staff@lifeforall-europe.org"]')).not.toBeNull();
  });

  it('says in the header when to come and how to get there', async () => {
    await setUp({
      meetings: [
        { type: 'Youth', weekday: 'saturday', startTime: '17:30' },
        { type: 'Service', weekday: 'sunday', startTime: '11:00' },
      ],
    });
    const header = page.querySelector('app-page-header')!;
    expect(text(header)).toContain('Sunday at 11:00');
    // Only the Sunday meetings: every meeting is in the practical information
    expect(text(header)).not.toContain('Youth');
    expect(text(page.querySelector('dl')!)).toContain('Youth');
    expect(text(header)).toContain('Calle de los Algodonales 40');
    expect(header.querySelector('a[href*="google.com/maps"]')).not.toBeNull();
  });

  it('says in the header when a church meets on another day', async () => {
    await setUp({ meetings: [{ type: 'Youth', weekday: 'saturday', startTime: '17:30' }] });
    expect(text(page.querySelector('app-page-header')!)).toContain('Saturday at 17:30');
  });

  it.each([true, false])('says what to expect once, with a street map: %s', async (hasMap) => {
    await setUp(hasMap ? {} : { address: null });
    expect(page.querySelectorAll('#expect-title')).toHaveLength(1);
  });

  it('opens a photo of the gallery in the viewer', async () => {
    // It stays for the specs that run after this one, so it has to open the dialog
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    await setUp({ gallery: [photo('one'), photo('two')] });
    page.querySelectorAll<HTMLButtonElement>('[aria-labelledby="photos-title"] button')[1].click();
    fixture.detectChanges();
    const viewer = page.querySelector('app-photo-viewer')!;
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
    expect(viewer.querySelector('img')!.getAttribute('alt')).toBe('Alt of two');
  });

  it('suggests only the churches of the same country, and always the whole list', async () => {
    open('madrid');
    backend.expectOne(EVENTS).flush([]);
    const rome = { ...PORTO, slug: 'rome', country: { code: 'IT', name: 'Italy' } };
    backend.expectOne(LIST).flush([MADRID, rome]);
    backend.expectOne(`${LIST}/madrid`).flush({ ...MADRID, ...NO_EXTRAS });
    await settle();
    const others = page.querySelector('nav[aria-labelledby="others-title"]')!;
    expect(others.querySelectorAll('li')).toHaveLength(0);
    expect(others.querySelector('a[href="/churches"]')).not.toBeNull();
  });

  it('shows the street map drawn for this church', async () => {
    await setUp();
    expect(streetMap()!.getAttribute('src')).toBe('/images/churches/maps/madrid.webp');
  });

  it('hides the street map once the church has moved', async () => {
    await setUp({ latitude: 40.42 });
    expect(streetMap()).toBeNull();
  });

  it('shows no street map nor directions without an address', async () => {
    await setUp({ address: null });
    expect(streetMap()).toBeNull();
    expect(text()).not.toContain('Directions');
    expect(text()).toContain('Contact us for the address');
  });

  it('shows only the events of this church', async () => {
    const elsewhere = { ...EVENT, slug: 'at-porto', place: { ...EVENT.place, church: null } };
    await setUp({}, [EVENT, elsewhere]);
    const links = [...page.querySelectorAll('[aria-labelledby="church-events-title"] h3 a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/events/at-madrid']);
  });

  it('has no section of events without any', async () => {
    await setUp();
    expect(page.querySelector('#church-events-title')).toBeNull();
  });

  it('shows the not-found page, with its 404, for a church that is not there', async () => {
    open('nope');
    backend.expectOne(EVENTS).flush([]);
    backend.expectOne(LIST).flush([MADRID]);
    backend
      .expectOne(`${LIST}/nope`)
      .flush({ code: 'RESOURCE_NOT_FOUND' }, { status: 404, statusText: 'Not Found' });
    await settle();
    expect(page.querySelector('app-not-found-page')).not.toBeNull();
    expect(response.status).toBe(404);
  });

  it('does not say "not found" when the API fails, and tries again', async () => {
    open('madrid');
    backend.expectOne(EVENTS).flush(null, { status: 500, statusText: 'Error' });
    backend.expectOne(LIST).flush([MADRID]);
    backend.expectOne(`${LIST}/madrid`).flush(null, { status: 500, statusText: 'Error' });
    await settle();
    expect(page.querySelector('app-not-found-page')).toBeNull();
    expect(text()).toContain("This church can't be shown right now");
    expect(response.status).toBe(503);

    [...page.querySelectorAll('button')].find((b) => text(b) === 'Try again')!.click();
    TestBed.tick();
    backend.expectOne(`${LIST}/madrid`).flush({ ...MADRID, ...NO_EXTRAS });
    await settle();
    expect(text(page.querySelector('h1')!)).toBe('Church in Madrid');
  });

  it('shows what the list knows at once when moving to another church', async () => {
    await setUp({ description: ['About Madrid.'] });
    params.next(convertToParamMap({ slug: 'porto' }));
    TestBed.tick();
    fixture.detectChanges();
    expect(text(page.querySelector('h1')!)).toBe('Church in Porto');
    expect(text()).not.toContain('About Madrid.');

    backend
      .expectOne(`${LIST}/porto`)
      .flush({ ...PORTO, ...NO_EXTRAS, description: ['About Porto.'] });
    await settle();
    expect(text()).toContain('About Porto.');
  });
});
