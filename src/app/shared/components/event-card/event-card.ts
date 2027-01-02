import { Component, computed, input } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EventSummary } from '../../../core/models/event';
import { IconDirective } from '../../directives/icon.directive';
import { PhotoFraming } from '../../directives/photo-framing.directive';
import { formatDateRange } from '../../utils/dates';
import { REGISTRATION_LABELS } from '../../utils/events';
import { COVER_RATIOS, eventListRatio, isPoster } from '../../utils/photo-framing';

/**
 * Card of an event: photo, title, dates, place and registration status. Nothing goes over the photo,
 * as many are posters. For three in a row or a carousel; fewer look better as app-event-row. Links to the event page. Meant for dark backgrounds (navy).
 * The title is an h3: place the card under an h2.
 */
@Component({
  imports: [NgOptimizedImage, PhotoFraming, RouterLink, IconDirective],
  selector: 'app-event-card',
  styleUrl: './event-card.css',
  templateUrl: './event-card.html',
})
export class EventCard {
  public event = input.required<EventSummary>();

  /** Width divided by height. */
  protected ratio = computed(() => {
    const cover = this.event().cover;
    return cover ? eventListRatio(cover.width / cover.height) : COVER_RATIOS.list;
  });
  /** How the cover goes in its 3:2 box: filling it, or whole when that would cut its sides. */
  protected fit = computed<'tall' | 'wide' | 'fill'>(() => {
    if (isPoster(this.ratio())) {
      return 'tall';
    }
    return this.ratio() > 1.6 ? 'wide' : 'fill';
  });
  protected dates = computed(() => formatDateRange(this.event().startDate, this.event().endDate));
  protected status = computed(() => REGISTRATION_LABELS[this.event().registration]);
}
