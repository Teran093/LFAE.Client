import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EventService } from '../../../../../core/services/event.service';
import { Carousel } from '../../../../../shared/components/carousel/carousel';
import { EventCard } from '../../../../../shared/components/event-card/event-card';

/** Upcoming events in a carousel. The whole section hides when there are none. */
@Component({
  imports: [RouterLink, Carousel, EventCard],
  selector: 'app-home-events',
  styleUrl: './home-events.css',
  templateUrl: './home-events.html',
})
export class HomeEvents {
  protected readonly events = inject(EventService).upcoming;
}
