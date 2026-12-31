import { NgOptimizedImage } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EventSummary } from '../../../../../core/models/event';
import { ButtonLink } from '../../../../../shared/components/button-link/button-link';
import { IconDirective } from '../../../../../shared/directives/icon.directive';
import { PhotoFraming } from '../../../../../shared/directives/photo-framing.directive';
import { PhotoLoading } from '../../../../../shared/directives/photo-loading.directive';
import { shortDateRange } from '../../../../../shared/utils/dates';
import { formatEventTimes, REGISTRATION_LABELS } from '../../../../../shared/utils/events';
import { injectGsap } from '../../../../../shared/utils/gsap';

/**
 * One event of the events page, across its whole width: a large photo with nothing over it, the days
 * in a notch cut out of its corner, and the rest beside it. The title is an h3: place it under an h2.
 */
@Component({
  imports: [NgOptimizedImage, RouterLink, ButtonLink, IconDirective, PhotoFraming, PhotoLoading],
  selector: 'app-event-row',
  styleUrl: './event-row.css',
  templateUrl: './event-row.html',
})
export class EventRow {
  public readonly event = input.required<EventSummary>();
  /** Puts the photo on the right on large screens. */
  public readonly reversed = input(false);

  protected readonly days = computed(() =>
    shortDateRange(this.event().startDate, this.event().endDate),
  );
  protected readonly times = computed(() => formatEventTimes(this.event()));
  protected readonly status = computed(() => REGISTRATION_LABELS[this.event().registration]);
  protected readonly place = computed(() => {
    const { church, venue, city, country } = this.event().place;
    return [church?.name ?? venue, city, country.name].filter(Boolean).join(', ');
  });

  constructor() {
    // The photo grows as it arrives, while what it shows moves away, and shrinks a little as it
    // leaves. It follows the scroll, so it never makes anyone wait. Only scales: with a clip-path
    // the corners turned square in Chrome while scrolling
    injectGsap(({ gsap, ScrollTrigger }) => {
      const frame = gsap.utils.toArray<HTMLElement>('.event-frame')[0];
      const scroller = ScrollTrigger.defaults({}).scroller;
      const bottom =
        scroller instanceof HTMLElement
          ? scroller.getBoundingClientRect().bottom
          : window.innerHeight;
      // A photo already on screen keeps its size: shrinking it now would be a jump
      if (frame.getBoundingClientRect().top > bottom) {
        gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
              trigger: frame,
              start: 'top bottom',
              end: 'clamp(top 40%)',
              scrub: 0.4,
            },
          })
          .from('.event-window', { scale: 0.75 })
          .from('.event-depth', { scale: 1.3 }, 0);
      }
      gsap.to(frame, {
        scale: 0.94,
        ease: 'none',
        scrollTrigger: { trigger: frame, start: 'bottom 35%', end: 'bottom top', scrub: 0.4 },
      });
    });
  }
}
