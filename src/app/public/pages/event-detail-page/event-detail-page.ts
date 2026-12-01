import { Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { TextLink } from '../../../shared/components/text-link/text-link';
import { map } from 'rxjs';
import { RegistrationStatus } from '../../../core/models/ministry-event';
import { ChurchService } from '../../../core/services/church.service';
import { EventService } from '../../../core/services/event.service';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { formatDateRange } from '../../../shared/utils/dates';
import { NotFoundPage } from '../not-found-page/not-found-page';

// TODO: i18n
const STATUS_LABELS: Record<RegistrationStatus, string> = {
  open: 'Registration open',
  'coming-soon': 'Registration coming soon',
  closed: 'Registration closed',
};

/** One upcoming event: photo, dates, place, registration. Past or unknown events show the 404. */
@Component({
  imports: [PageHeader, ButtonLink, IconDirective, TextLink, NotFoundPage],
  selector: 'app-event-detail-page',
  styleUrl: './event-detail-page.css',
  templateUrl: './event-detail-page.html',
})
export class EventDetailPage {
  private readonly events = inject(EventService);
  private readonly churches = inject(ChurchService);
  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id') ?? '')),
    { initialValue: '' },
  );

  protected readonly event = computed(() => this.events.find(this.id()));
  protected readonly church = computed(() => {
    const churchId = this.event()?.churchId;
    return churchId ? this.churches.find(churchId) : undefined;
  });
  protected readonly dates = computed(() => {
    const event = this.event();
    return event ? formatDateRange(event.startDate, event.endDate) : '';
  });
  protected readonly status = computed(() => {
    const event = this.event();
    return event ? STATUS_LABELS[event.status] : '';
  });
  /** The button only makes sense while people can actually register. */
  protected readonly registrationUrl = computed(() => {
    const event = this.event();
    return event?.status === 'open' ? event.registrationUrl : undefined;
  });
  protected readonly crumbs = [{ label: 'Events', link: '/events' }]; // TODO: i18n

  constructor() {
    // The route title can't know the event's name, so it is set here
    const title = inject(Title);
    effect(() => {
      const event = this.event();
      // TODO: i18n
      title.setTitle(`${event ? event.title : 'Page not found'} | Life For All Europe`);
    });
  }
}
