import { Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { EventDetail, RegistrationStatus } from '../../../core/models/event';
import { EventService } from '../../../core/services/event.service';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { ContentUnavailable } from '../../../shared/components/content-unavailable/content-unavailable';
import {
  PageHeader,
  PageHeaderImage,
  PageHeaderPoster,
} from '../../../shared/components/page-header/page-header';
import { StreetMap } from '../../../shared/components/street-map/street-map';
import { TextLink } from '../../../shared/components/text-link/text-link';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { appleMapsUrl, googleMapsUrl, streetMapOf } from '../../../shared/utils/churches';
import { formatDateRange } from '../../../shared/utils/dates';
import { eventMapPlace, formatEventTimes } from '../../../shared/utils/events';
import { eventListRatio, isPoster } from '../../../shared/utils/photo-framing';
import { NotFoundPage } from '../not-found-page/not-found-page';

/** Under the word "Registration". */
// TODO: i18n
const REGISTRATION: Record<RegistrationStatus, string> = {
  not_needed: 'Not needed',
  coming_soon: 'Coming soon',
  open: 'Open',
  closed: 'Closed',
};

/** One upcoming event: when and where in the header, then its details. Past ones show the 404. */
@Component({
  imports: [
    PageHeader,
    ButtonLink,
    ContentUnavailable,
    IconDirective,
    StreetMap,
    TextLink,
    NotFoundPage,
  ],
  selector: 'app-event-detail-page',
  styleUrl: './event-detail-page.css',
  templateUrl: './event-detail-page.html',
})
export class EventDetailPage {
  private readonly service = inject(EventService);
  private readonly slug = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('slug') ?? '')),
    { initialValue: '' },
  );

  private readonly detail = this.service.detailResource(this.slug);
  protected readonly status = this.detail.status;

  /** The API's answer, or what the list knows while the rest (its description) arrives. */
  private readonly answer = computed<EventDetail | undefined>(() => {
    if (this.detail.hasValue()) {
      return this.detail.value();
    }
    const known = this.status() === 'loading' ? this.service.find(this.slug()) : undefined;
    return known && { ...known, description: [] };
  });
  private readonly isOver = computed(() => {
    const event = this.answer();
    return event !== undefined && this.service.isOver(event);
  });
  protected readonly event = computed(() => (this.isOver() ? undefined : this.answer()));
  /** It is over, or the API answered that there is no such event, instead of failing. */
  protected readonly isNotFound = computed(() => {
    const error = this.detail.error();
    return this.isOver() || (error instanceof AppError && error.httpStatus === 404);
  });

  protected readonly headerImage = computed<PageHeaderImage | undefined>(() => {
    const cover = this.event()?.cover;
    return cover && !isPoster(cover.width / cover.height)
      ? { src: cover.url, alt: cover.alt, framing: cover.framing }
      : undefined;
  });
  protected readonly poster = computed<PageHeaderPoster | undefined>(() => {
    const cover = this.event()?.cover;
    if (!cover || !isPoster(cover.width / cover.height)) {
      return undefined;
    }
    const ratio = eventListRatio(cover.width / cover.height);
    return { src: cover.url, alt: cover.alt, ratio, framing: cover.framing };
  });
  protected readonly dates = computed(() => {
    const event = this.event();
    return event ? formatDateRange(event.startDate, event.endDate) : '';
  });
  protected readonly times = computed(() => {
    const event = this.event();
    return event ? formatEventTimes(event) : null;
  });
  protected readonly registration = computed(() => {
    const event = this.event();
    return event ? REGISTRATION[event.registration] : '';
  });
  /** The links to the maps, when the place is known well enough. */
  protected readonly directions = computed(() => {
    const event = this.event();
    const place = event && eventMapPlace(event);
    return place ? { google: googleMapsUrl(place), apple: appleMapsUrl(place) } : null;
  });
  /** Only at a church that has one: its picture was drawn for the church's page. */
  protected readonly streetMap = computed(() => {
    const place = this.event()?.place;
    return place?.church ? streetMapOf({ ...place, slug: place.church.slug }) : null;
  });
  protected readonly crumbs = [{ label: 'Events', link: '/events' }]; // TODO: i18n

  constructor() {
    // The route title can't know the event's name, so it is set here
    const title = inject(Title);
    effect(() => {
      const fallback = this.isNotFound() ? 'Page not found' : 'Event';
      // TODO: i18n
      title.setTitle(`${this.event()?.title ?? fallback} | Life For All Europe`);
    });
  }

  protected retry(): void {
    this.detail.reload();
  }
}
