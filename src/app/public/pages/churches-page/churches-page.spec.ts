import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, RESPONSE_INIT } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { appConfig } from '../../../app.config';
import { API_BASE_URL } from '../../../core/tokens/api-base-url';
import { loadGsap } from '../../../shared/utils/gsap';
import { ChurchesPage } from './churches-page';

const URL = '/api/churches';
const GIJON = {
  slug: 'gijon',
  type: 'church',
  name: 'Church in Gijón',
  city: 'Gijón',
  country: { code: 'ES', name: 'Spain' },
  address: null,
  latitude: 43.5322,
  longitude: -5.6611,
  meetings: [{ type: 'Service', weekday: 'sunday', startTime: '10:00' }],
  cover: null,
};
const PORTO = {
  ...GIJON,
  slug: 'porto',
  name: 'Church in Porto',
  city: 'Porto',
  country: { code: 'PT', name: 'Portugal' },
  address: 'Rua Antero de Quental 1046',
  latitude: 41.167453,
  longitude: -8.610805,
  meetings: [
    { type: 'Youth', weekday: 'saturday', startTime: '17:30' },
    { type: 'Service', weekday: 'sunday', startTime: '10:00' },
  ],
};

describe('ChurchesPage', () => {
  let fixture: ComponentFixture<ChurchesPage>;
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
    fixture = TestBed.createComponent(ChurchesPage);
    page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
    fixture.detectChanges();
  }

  async function setUp(churches: object[]): Promise<void> {
    open();
    backend.expectOne(URL).flush(churches);
    await settle();
  }

  function text(element: Element = page): string {
    return element.textContent!.replace(/\s+/g, ' ').trim();
  }

  function rows(): HTMLElement[] {
    return [...page.querySelectorAll<HTMLElement>('[data-church]')];
  }

  function press(label: string): void {
    [...page.querySelectorAll('button')].find((b) => text(b) === label)!.click();
  }

  it('lists the churches of the API, each linking to its page by its slug', async () => {
    await setUp([PORTO, GIJON]);
    const links = rows().map((row) => row.querySelector('h3 a')!);
    expect(links.map((a) => text(a))).toEqual(['Church in Porto', 'Church in Gijón']);
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/churches/porto',
      '/churches/gijon',
    ]);
  });

  it('groups the churches under their country, in the order they come', async () => {
    await setUp([PORTO, GIJON, { ...GIJON, slug: 'solares', name: 'Church in Solares' }]);
    const groups = [...page.querySelectorAll('[data-country]')];
    expect(groups.map((group) => text(group.querySelector('h2')!))).toEqual(['Portugal', 'Spain']);
    expect(groups.map((group) => group.querySelectorAll('[data-church]').length)).toEqual([1, 2]);
  });

  it('shows the cover of a church, or the crown when it has none', async () => {
    const url = 'https://images.example.org/porto.webp';
    const cover = { url, width: 1200, height: 800, alt: 'A meeting', caption: null };
    await setUp([{ ...PORTO, cover }, GIJON]);
    expect(rows()[0].querySelector('img')!.getAttribute('src')).toBe(url);
    expect(rows()[1].querySelector('img')!.getAttribute('src')).toContain('crown');
  });

  it('lights up the dot of the church being pointed at or focused', async () => {
    await setUp([PORTO, GIJON]);
    const lit = () => page.querySelector('.map-dot-lit');
    expect(lit()).toBeNull();

    for (const [start, end] of [
      ['pointerenter', 'pointerleave'],
      ['focusin', 'focusout'],
    ]) {
      rows()[1].dispatchEvent(new Event(start));
      fixture.detectChanges();
      const dot = page.querySelectorAll('.map-dot')[1];
      expect(lit()!.getAttribute('cx')).toBe(dot.getAttribute('cx'));
      expect(text(page.querySelector('.map-city.is-lit')!)).toBe('Gijón');
      // Only the others step back
      const lights = [...page.querySelectorAll<SVGElement>('.map-light')];
      expect(lights.map((light) => light.style.opacity)).toEqual(['0.5', '1']);

      rows()[1].dispatchEvent(new Event(end));
      fixture.detectChanges();
      expect(lit()).toBeNull();
    }
  });

  it('shows every meeting with its type', async () => {
    await setUp([PORTO]);
    expect(text(rows()[0])).toContain('Saturday at 17:30 Youth');
    expect(text(rows()[0])).toContain('Sunday at 10:00 Service');
  });

  it('gives directions only to the churches with an address', async () => {
    await setUp([PORTO, GIJON]);
    expect(rows()[0].querySelector('a[href*="google.com/maps"]')!.getAttribute('href')).toContain(
      '41.167453,-8.610805',
    );
    expect(rows()[1].querySelector('a[href*="google.com/maps"]')).toBeNull();
    expect(rows()[1].querySelector('a[href="/contact-us?church=gijon"]')).not.toBeNull();
  });

  it('looks for the address when the church has no position', async () => {
    await setUp([{ ...PORTO, latitude: null, longitude: null }]);
    const href = rows()[0].querySelector('a[href*="google.com/maps"]')!.getAttribute('href')!;
    expect(new globalThis.URL(href).searchParams.get('q')).toBe(
      'Rua Antero de Quental 1046, Porto, Portugal',
    );
  });

  it('draws a dot only for the churches with a position on the map', async () => {
    const elsewhere = { ...GIJON, slug: 'london', city: 'London', latitude: 60, longitude: 30 };
    await setUp([PORTO, { ...GIJON, latitude: null, longitude: null }, elsewhere]);
    expect(page.querySelectorAll('.map-dot')).toHaveLength(1);
    expect(page.querySelector('.map-frame')!.getAttribute('aria-label')).toBe(
      'Map of our churches in Porto.',
    );
  });

  it('filters by country', async () => {
    await setUp([PORTO, GIJON]);
    press('Spain');
    fixture.detectChanges();
    expect(rows()).toHaveLength(1);
    expect(text()).toContain('Showing 1 church');
  });

  it('says so when there are no churches', async () => {
    await setUp([]);
    expect(text()).toContain('No churches to show yet');
    expect(response.status).toBeUndefined();
  });

  it('explains a failure, tries again, and tells search engines it is temporary', async () => {
    open();
    expect(text()).toContain('Loading');
    backend.expectOne(URL).flush(null, { status: 500, statusText: 'Error' });
    await settle();
    expect(text()).toContain("The churches can't be shown right now");
    expect(response.status).toBe(503);

    press('Try again');
    TestBed.tick();
    backend.expectOne(URL).flush([PORTO]);
    await settle();
    expect(rows()).toHaveLength(1);
  });

  it('points to the contact page while there is no backend', async () => {
    open(null);
    await settle();
    expect(text()).toContain("The churches can't be shown right now");
    expect(text()).not.toContain('Try again');
    expect(page.querySelector('a[href="/contact-us"]')).not.toBeNull();
  });
});
