import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EventService } from '../../../../../core/services/event.service';
import { Carousel } from '../../../../../shared/components/carousel/carousel';
import { EventCard } from '../../../../../shared/components/event-card/event-card';
import { injectGsap } from '../../../../../shared/utils/gsap';

/** Upcoming events in a carousel of poster cards. The whole section hides when there are none. */
@Component({
  imports: [RouterLink, Carousel, EventCard],
  selector: 'app-home-events',
  styleUrl: './home-events.css',
  templateUrl: './home-events.html',
})
export class HomeEvents {
  protected readonly events = inject(EventService).upcoming;

  constructor() {
    injectGsap(({ gsap }) => {
      // The posters are revealed once, one after another, like a curtain rising
      gsap.from('.event-card', {
        clipPath: 'inset(100% 0% 0% 0% round 1rem)',
        y: 40,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.12,
        scrollTrigger: { trigger: '.events-carousel', start: 'top 85%', once: true },
      });
    });
  }
}
