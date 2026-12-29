import { Component, computed, input } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EventSummary } from '../../../core/models/event';
import { IconDirective } from '../../directives/icon.directive';
import { PhotoFraming } from '../../directives/photo-framing.directive';
import { dateBadge, formatDateRange } from '../../utils/dates';
import { REGISTRATION_LABELS } from '../../utils/events';

/**
 * Poster card of an event: photo, date badge, title, dates, place and registration status.
 * Links to the event page. Meant for dark backgrounds (navy).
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

  protected dates = computed(() => formatDateRange(this.event().startDate, this.event().endDate));
  protected badge = computed(() => dateBadge(this.event().startDate));
  protected status = computed(() => REGISTRATION_LABELS[this.event().registration]);
}
