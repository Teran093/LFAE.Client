import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EventSummary } from '../../../core/models/event';
import { loadGsap } from '../../utils/gsap';
import { EventRow } from './event-row';

const EVENT: EventSummary = {
  slug: 'conference-2027',
  title: 'Conference 2027',
  summary: 'Three days together.',
  startDate: '2027-05-14',
  endDate: '2027-05-17',
  startTime: '20:00',
  endTime: null,
  place: {
    church: null,
    venue: 'Hotel Example',
    address: null,
    city: 'Porto',
    country: { code: 'PT', name: 'Portugal' },
    latitude: null,
    longitude: null,
  },
  registration: 'open',
  registrationUrl: 'https://forms.example.org/1',
  cover: {
    url: 'https://images.example.org/cover.webp',
    width: 1200,
    height: 800,
    alt: 'People singing',
    caption: null,
    framing: { focusX: 20, focusY: 30, zoom: 1.5 },
  },
};

describe('EventRow', () => {
  beforeAll(() => {
    // jsdom has none and GSAP asks for it; "no match" runs no animation
    window.matchMedia ??= () =>
      ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as never;
  });

  // The row loads GSAP by itself: ending before it arrives is an error in Vitest
  afterAll(async () => {
    await loadGsap();
  });

  function show(changes: Partial<EventSummary> = {}): HTMLElement {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(EventRow);
    fixture.componentRef.setInput('event', { ...EVENT, ...changes });
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const text = (row: HTMLElement) => row.textContent!.replace(/\s+/g, ' ');
  const register = (row: HTMLElement) => row.querySelector('a[href="https://forms.example.org/1"]');

  it('says what, when and where, and links to the page of the event', () => {
    const row = show();
    const link = row.querySelector('h3 a')!;
    expect(link.getAttribute('href')).toBe('/events/conference-2027');
    expect(text(row)).toContain('Conference 2027');
    expect(text(row)).toContain('14–17 May 2027');
    expect(text(row)).toContain('Starts Friday at 20:00');
    expect(text(row)).toContain('Three days together.');
    expect(text(row)).toContain('Hotel Example, Porto, Portugal');
  });

  it('opens the event from the title, the photo and the button, and from nowhere else', () => {
    const row = show();
    const links = [...row.querySelectorAll('a[href="/events/conference-2027"]')];
    expect(links).toHaveLength(3);
    const [photo, title, button] = links;
    expect(title.closest('h3')).not.toBeNull();
    expect(button.textContent!.replace(/\s+/g, ' ').trim()).toBe('See details of Conference 2027');

    // The photo's link repeats the title's, so only the mouse and the finger get it
    expect(photo.closest('.event-window')).not.toBeNull();
    expect(photo.getAttribute('tabindex')).toBe('-1');
    expect(photo.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows the part of the cover chosen in the dashboard, or the crown without one', () => {
    const image = show().querySelector<HTMLImageElement>('img[alt="People singing"]')!;
    expect(image.style.objectPosition).toBe('20% 30%');

    TestBed.resetTestingModule();
    const images = [...show({ cover: null }).querySelectorAll('img')];
    expect(images.map((img) => img.getAttribute('src'))).toEqual([
      '/images/brand/lfae-crown-white.webp',
    ]);
  });

  it('shows a poster whole, with nothing over it', () => {
    const poster = { ...EVENT.cover!, width: 1080, height: 1350 };
    const row = show({ cover: poster });
    const article = row.querySelector<HTMLElement>('.event-row')!;
    expect(article.style.getPropertyValue('--ratio')).toBe('0.8');
    expect(row.querySelector('.event-frame')!.textContent!.trim()).toBe('');
  });

  it('offers the form only while registration is open', () => {
    expect(register(show())).not.toBeNull();
    TestBed.resetTestingModule();
    const closed = show({ registration: 'closed', registrationUrl: null });
    expect(register(closed)).toBeNull();
    expect(text(closed)).toContain('Registration closed');
    TestBed.resetTestingModule();
    expect(text(show({ registration: 'not_needed', registrationUrl: null }))).not.toMatch(
      /regist/i,
    );
  });
});
