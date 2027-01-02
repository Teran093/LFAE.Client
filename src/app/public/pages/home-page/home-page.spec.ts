import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { appConfig } from '../../../app.config';
import { API_BASE_URL } from '../../../core/tokens/api-base-url';
import { loadGsap } from '../../../shared/utils/gsap';
import { HomePage } from './home-page';

const URL = '/api/events';

function event(slug: string) {
  return {
    slug,
    title: slug,
    startDate: '2099-01-16',
    endDate: null,
    place: { church: null, city: 'Porto', country: { code: 'PT', name: 'Portugal' } },
    registration: 'not_needed',
    cover: null,
  };
}

describe('HomePage', () => {
  let fixture: ComponentFixture<HomePage>;
  let page: HTMLElement;
  let backend: HttpTestingController;

  beforeAll(() => {
    // jsdom has none of these, and GSAP and the carousels ask for them
    window.matchMedia ??= () =>
      ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as never;
    class NoObserver {
      public observe = vi.fn();
      public unobserve = vi.fn();
      public disconnect = vi.fn();
    }
    window.IntersectionObserver ??= NoObserver as never;
    window.ResizeObserver ??= NoObserver as never;
  });

  // The pages load GSAP by themselves: ending before it arrives is an error in Vitest
  afterAll(async () => {
    await loadGsap({ splitText: true });
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '' },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(HomePage);
    page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
    fixture.detectChanges();
  }

  it('shows the next three events', async () => {
    backend.expectOne(URL).flush(['one', 'two', 'three', 'four'].map(event));
    await settle();
    const links = [...page.querySelectorAll('app-home-events h3 a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/events/one',
      '/events/two',
      '/events/three',
    ]);
    expect(page.querySelectorAll('app-event-card')).toHaveLength(3);
  });

  it('shows one or two events as large rows, as cards would leave the band half empty', async () => {
    backend.expectOne(URL).flush(['one', 'two'].map(event));
    await settle();
    expect(page.querySelectorAll('app-home-events app-event-row')).toHaveLength(2);
    expect(page.querySelector('app-event-card')).toBeNull();
  });

  it('has no section of events without any, or when the API fails', async () => {
    expect(page.querySelector('app-home-events')).toBeNull();
    backend.expectOne(URL).flush(null, { status: 500, statusText: 'Error' });
    await settle();
    expect(page.querySelector('app-home-events')).toBeNull();
    expect(page.querySelector('app-home-hero')).not.toBeNull();
  });
});
