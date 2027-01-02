import { Component, inject } from '@angular/core';
import { EventService } from '../../../core/services/event.service';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { ContentUnavailable } from '../../../shared/components/content-unavailable/content-unavailable';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { PageHeader, PageHeaderImage } from '../../../shared/components/page-header/page-header';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { SOCIAL_LINKS } from '../../layout/site-links';
import { EventRow } from '../../../shared/components/event-row/event-row';

/** Every upcoming event with a large photo. When there are none, it points to the ministry's channels. */
@Component({
  imports: [PageHeader, EventRow, EmptyState, ContentUnavailable, ButtonLink, IconDirective],
  selector: 'app-events-page',
  styleUrl: './events-page.css',
  templateUrl: './events-page.html',
})
export class EventsPage {
  private readonly service = inject(EventService);

  protected readonly events = this.service.upcoming;
  protected readonly status = this.service.events.status;
  protected readonly headerImage: PageHeaderImage = {
    src: '/images/events/header.webp',
    // TODO: i18n
    alt: 'Night views of Porto, Valencia, Stuttgart and Rome side by side',
    // The cities sit in the image's right half: keep them in view on narrow screens
    position: '72% center',
  };
  /** Instagram and YouTube are where new events are announced first. */
  protected readonly channels = SOCIAL_LINKS.filter((channel) => channel.label !== 'Spotify');

  protected retry(): void {
    this.service.events.reload();
  }
}
