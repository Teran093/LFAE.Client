import { isPlatformBrowser } from '@angular/common';
import { httpResource, HttpResourceRef } from '@angular/common/http';
import {
  computed,
  DestroyRef,
  DOCUMENT,
  inject,
  PLATFORM_ID,
  Service,
  signal,
} from '@angular/core';
import { injectIsBuildTime } from '../../shared/utils/build-time';
import { eventsToday, isEventOver } from '../../shared/utils/events';
import { EventDetail, EventSummary } from '../models/event';
import { API_BASE_URL } from '../tokens/api-base-url';

/** The upcoming events as visitors see them. The dashboard has its own service. */
@Service()
export class EventService {
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url = this.baseUrl === null ? null : `${this.baseUrl}/api/events`;
  private readonly isBuildTime = injectIsBuildTime();
  private readonly today = signal(eventsToday());

  /** The API's answer, soonest first. Show `upcoming` instead: this one may be a day old. */
  public readonly events = httpResource<EventSummary[]>(
    () => (this.isBuildTime ? undefined : (this.url ?? undefined)),
    { defaultValue: [] },
  );

  /** Upcoming events, soonest first; none while loading or after an error. */
  public readonly upcoming = computed(() =>
    // value() throws after an error
    this.events.hasValue() ? this.events.value().filter((event) => !this.isOver(event)) : [],
  );

  constructor() {
    // A tab left open past midnight must drop the events that ended. Browser only: on the server
    // the service lives for one request, and a timer would keep the render from finishing.
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      const document = inject(DOCUMENT);
      const refresh = (): void => this.today.set(eventsToday());
      const timer = setInterval(refresh, 60 * 60 * 1000);
      // Background tabs throttle timers: check again as soon as the tab is shown
      document.addEventListener('visibilitychange', refresh);
      inject(DestroyRef).onDestroy(() => {
        clearInterval(timer);
        document.removeEventListener('visibilitychange', refresh);
      });
    }
  }

  /** Whether an event ended since the API answered: the Worker keeps answers for up to a day. */
  public isOver(event: Pick<EventSummary, 'startDate' | 'endDate'>): boolean {
    return isEventOver(event, this.today());
  }

  /** Upcoming events hosted by one church, soonest first. */
  public atChurch(slug: string): EventSummary[] {
    return this.upcoming().filter((event) => event.place.church?.slug === slug);
  }

  /** An upcoming event of the list by its slug. */
  public find(slug: string): EventSummary | undefined {
    return this.upcoming().find((event) => event.slug === slug);
  }

  /**
   * The page of the event `slug` returns. Call it where `inject()` works (e.g. a component's
   * field): the resource is destroyed with whoever creates it.
   */
  public detailResource(slug: () => string): HttpResourceRef<EventDetail | undefined> {
    return httpResource<EventDetail>(() =>
      this.url === null ? undefined : `${this.url}/${encodeURIComponent(slug())}`,
    );
  }
}
