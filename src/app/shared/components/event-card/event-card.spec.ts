import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EventSummary } from '../../../core/models/event';
import { EventCard } from './event-card';

const EVENT: EventSummary = {
  slug: 'conference-2027',
  title: 'Conference 2027',
  summary: null,
  startDate: '2027-01-16',
  endDate: '2027-01-18',
  startTime: null,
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

describe('EventCard', () => {
  function show(changes: Partial<EventSummary> = {}): HTMLElement {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture: ComponentFixture<EventCard> = TestBed.createComponent(EventCard);
    fixture.componentRef.setInput('event', { ...EVENT, ...changes });
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('links to the page of the event and says when and where it is', () => {
    const card = show();
    const link = card.querySelector('h3 a')!;
    expect(link.getAttribute('href')).toBe('/events/conference-2027');
    expect(link.textContent).toContain('Conference 2027');
    // Once: a badge with the day over the cover would hide the text of a poster
    expect(card.textContent!.match(/2027/g)).toHaveLength(2);
    expect(card.textContent).toMatch(/16\s*–\s*18 January 2027/);
    expect(card.textContent).toContain('Porto, Portugal');
    expect(card.textContent).toContain('Registration open');
  });

  it('shows the part of the cover chosen in the dashboard', () => {
    const image = show().querySelector<HTMLImageElement>('img')!;
    expect(image.alt).toBe('People singing');
    expect(image.style.objectPosition).toBe('20% 30%');
  });

  it.each([1500, 675])('shows a poster whole, over itself out of focus (1200 x %i)', (height) => {
    const images = [...show({ cover: { ...EVENT.cover!, height } }).querySelectorAll('img')];
    expect(images.map((image) => image.alt)).toEqual(['', 'People singing']);
  });

  it('shows the crown when there is no cover', () => {
    const images = [...show({ cover: null }).querySelectorAll('img')];
    expect(images.map((image) => image.getAttribute('src'))).toEqual([
      '/images/brand/lfae-crown-white.webp',
    ]);
    expect(images[0].alt).toBe('');
  });

  it('says nothing about registration when there is none', () => {
    expect(show({ registration: 'not_needed' }).textContent).not.toMatch(/registration/i);
  });
});
