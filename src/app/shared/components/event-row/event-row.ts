import { NgOptimizedImage } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EventSummary } from '../../../core/models/event';
import { ButtonLink } from '../button-link/button-link';
import { IconDirective } from '../../directives/icon.directive';
import { PhotoFraming } from '../../directives/photo-framing.directive';
import { PhotoLoading } from '../../directives/photo-loading.directive';
import { shortDateRange } from '../../utils/dates';
import { formatEventTimes, REGISTRATION_LABELS } from '../../utils/events';
import { injectGsap } from '../../utils/gsap';
import { COVER_RATIOS, eventListRatio, isPoster } from '../../utils/photo-framing';

/**
 * One event across the whole width of the page: its cover, large, in its own shape and with
 * nothing over it (many are posters), and the rest beside it. The title is an h3: place it under an h2.
 */
@Component({
  imports: [NgOptimizedImage, RouterLink, ButtonLink, IconDirective, PhotoFraming, PhotoLoading],
  selector: 'app-event-row',
  styleUrl: './event-row.css',
  templateUrl: './event-row.html',
})
export class EventRow {
  public readonly event = input.required<EventSummary>();
  /** For navy backgrounds. */
  public readonly onDark = input(false);
  /** Puts the photo on the right on large screens. */
  public readonly reversed = input(false);

  /** Width divided by height. */
  protected readonly ratio = computed(() => {
    const cover = this.event().cover;
    return cover ? eventListRatio(cover.width / cover.height) : COVER_RATIOS.list;
  });
  protected readonly isPoster = computed(() => isPoster(this.ratio()));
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
          .from('.event-window', { scale: 0.9 })
          .from('.event-depth', { scale: 1.15 }, 0);
      }
      gsap.to(frame, {
        scale: 0.94,
        ease: 'none',
        scrollTrigger: { trigger: frame, start: 'bottom 35%', end: 'bottom top', scrub: 0.4 },
      });
    });
  }
}
