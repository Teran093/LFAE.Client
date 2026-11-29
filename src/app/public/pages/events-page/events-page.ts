import { Component, inject } from '@angular/core';
import { EventService } from '../../../core/services/event.service';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { EventCard } from '../../../shared/components/event-card/event-card';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { injectGsap } from '../../../shared/utils/gsap';
import { SOCIAL_LINKS } from '../../layout/site-links';

/** Every upcoming event as a poster. When there are none, it points to the ministry's channels. */
@Component({
  imports: [PageHeader, EventCard, EmptyState, ButtonLink, IconDirective],
  selector: 'app-events-page',
  styleUrl: './events-page.css',
  templateUrl: './events-page.html',
})
export class EventsPage {
  protected readonly events = inject(EventService).upcoming;
  /** Instagram and YouTube are where new events are announced first. */
  protected readonly channels = SOCIAL_LINKS.filter((channel) => channel.label !== 'Spotify');

  constructor() {
    injectGsap(({ gsap }) => {
      // The posters rise once like a curtain, the same move as on the home
      gsap.from('.event-card', {
        clipPath: 'inset(100% 0% 0% 0% round 1rem)',
        y: 40,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.12,
      });
    });
  }
}
