import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EventService } from '../../../../../core/services/event.service';
import { Carousel } from '../../../../../shared/components/carousel/carousel';
import { EventCard } from '../../../../../shared/components/event-card/event-card';
import { EventRow } from '../../../../../shared/components/event-row/event-row';
import { injectGsap } from '../../../../../shared/utils/gsap';

/**
 * The next three events as cards: a carousel on small screens, a row on large ones where the hovered
 * card widens. With only one or two, large rows as in the events page. The home shows it only when there are events.
 */
@Component({
  imports: [RouterLink, Carousel, EventCard, EventRow],
  selector: 'app-home-events',
  styleUrl: './home-events.css',
  templateUrl: './home-events.html',
})
export class HomeEvents {
  private readonly upcoming = inject(EventService).upcoming;
  /** The home shows the next three; the rest are on the events page. */
  protected readonly events = computed(() => this.upcoming().slice(0, 3));

  constructor() {
    injectGsap(({ gsap, ScrollTrigger }) => {
      // The cards are revealed once, one after another, like a curtain rising
      if (this.events().length === 3) {
        gsap.from('.event-card', {
          clipPath: 'inset(100% 0% 0% 0% round 1rem)',
          y: 40,
          duration: 0.9,
          ease: 'power3.out',
          stagger: 0.12,
          clearProps: 'clipPath,transform',
          scrollTrigger: { trigger: '.events-carousel', start: 'top 85%', once: true },
        });
      }
      // Events that arrive after the page push the sections below down: measure them again
      ScrollTrigger.refresh();
    });
  }
}
