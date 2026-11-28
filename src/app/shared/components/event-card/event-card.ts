import { Component, computed, input } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MinistryEvent, RegistrationStatus } from '../../../core/models/ministry-event';
import { IconDirective } from '../../directives/icon.directive';
import { dateBadge, formatDateRange } from '../../utils/dates';

// TODO: i18n
const STATUS_LABELS: Record<RegistrationStatus, string> = {
  open: 'Registration open',
  'coming-soon': 'Registration coming soon',
  closed: 'Registration closed',
};

/**
 * Poster card of an event: photo, date badge, title, dates, place and registration status.
 * Links to the event page. Meant for dark backgrounds (navy).
 * The title is an h3: place the card under an h2.
 */
@Component({
  imports: [NgOptimizedImage, RouterLink, IconDirective],
  selector: 'app-event-card',
  styleUrl: './event-card.css',
  templateUrl: './event-card.html',
})
export class EventCard {
  public event = input.required<MinistryEvent>();

  protected dates = computed(() => formatDateRange(this.event().startDate, this.event().endDate));
  protected badge = computed(() => dateBadge(this.event().startDate));
  protected status = computed(() => STATUS_LABELS[this.event().status]);
}
