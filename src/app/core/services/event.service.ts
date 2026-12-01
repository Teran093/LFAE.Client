import { isPlatformBrowser } from '@angular/common';
import {
  computed,
  DestroyRef,
  DOCUMENT,
  inject,
  isDevMode,
  PLATFORM_ID,
  Service,
  signal,
} from '@angular/core';
import { MinistryEvent } from '../models/ministry-event';

// TODO: replace with the API (httpResource)
// TODO: store event photos somewhere other than public/images/events: they change with every event
const EVENTS: MinistryEvent[] = [
  {
    id: 'spanish-conference-2026',
    title: 'Spanish Conference 2026', // TODO: i18n
    startDate: '2026-12-05',
    endDate: '2026-12-07',
    location: 'Madrid, Spain', // TODO: i18n
    status: 'coming-soon',
    image: '/images/events/madrid.webp',
    imageAlt: 'Aerial view of Madrid', // TODO: i18n
  },
  // Samples so the events carousel can be seen with several events during development
  {
    id: 'sample-porto',
    title: 'Sample event in Porto',
    startDate: '2027-02-13',
    location: 'Porto, Portugal',
    churchId: 'porto',
    status: 'open',
    registrationUrl: 'https://example.org/sample-registration',
    image: '/images/events/porto.webp',
    imageAlt: 'View of Porto',
    sample: true,
  },
  {
    id: 'sample-vaihingen',
    title: 'Sample event in Vaihingen',
    startDate: '2027-04-02',
    endDate: '2027-04-04',
    location: 'Vaihingen, Germany',
    status: 'coming-soon',
    image: '/images/events/vaihingen.webp',
    imageAlt: 'View of Vaihingen',
    sample: true,
  },
  {
    id: 'sample-european-conference',
    title: 'Sample European conference with a longer title',
    startDate: '2027-07-23',
    endDate: '2027-07-26',
    location: 'Torres Vedras, Portugal',
    status: 'closed',
    image: '/images/events/portugal.webp',
    imageAlt: 'Portuguese landscape',
    sample: true,
  },
];

// TODO: review the architecture of this service (temporary, built during the site migration)
/** Upcoming ministry events. The home and the events page read them from here. */
@Service()
export class EventService {
  private readonly today = signal(todayIso());

  /** Upcoming events, soonest first. Ended events, and samples in production, are left out. */
  public readonly upcoming = computed(() => upcomingEvents(EVENTS, this.today()));

  constructor() {
    // A tab left open past midnight must drop the events that ended. Browser only: on the server
    // the service lives for one request, and a timer would keep the render from finishing.
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      const document = inject(DOCUMENT);
      const refresh = (): void => this.today.set(todayIso());
      const timer = setInterval(refresh, 60 * 60 * 1000);
      // Background tabs throttle timers: check again as soon as the tab is shown
      document.addEventListener('visibilitychange', refresh);
      inject(DestroyRef).onDestroy(() => {
        clearInterval(timer);
        document.removeEventListener('visibilitychange', refresh);
      });
    }
  }

  /** Upcoming events hosted by one church, soonest first. */
  public atChurch(churchId: string): MinistryEvent[] {
    return this.upcoming().filter((event) => event.churchId === churchId);
  }

  /** An upcoming event by its id. Past and unknown events give `undefined` (a 404). */
  public find(id: string): MinistryEvent | undefined {
    return this.upcoming().find((event) => event.id === id);
  }
}

/** An event stays upcoming until the end of its last day. */
function upcomingEvents(events: MinistryEvent[], today: string): MinistryEvent[] {
  return events
    .filter((event) => isDevMode() || !event.sample)
    .filter((event) => (event.endDate ?? event.startDate) >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
}

/**
 * Today's date as YYYY-MM-DD in the ministry's time zone, so the server (SSR) and the browser
 * agree on which events have ended. ISO dates compare correctly as plain strings.
 */
function todayIso(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
}
