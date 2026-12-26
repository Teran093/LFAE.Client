import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TextLink } from '../../../shared/components/text-link/text-link';
import { ChurchCountry } from '../../../core/models/church';
import { ChurchService } from '../../../core/services/church.service';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { ContentUnavailable } from '../../../shared/components/content-unavailable/content-unavailable';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { PageHeader, PageHeaderImage } from '../../../shared/components/page-header/page-header';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { formatMeetingTime, googleMapsUrl } from '../../../shared/utils/churches';
import { ChurchesMap } from './sections/churches-map/churches-map';

/** Every church with its address, meetings and directions, a country filter and a map. */
@Component({
  imports: [
    PageHeader,
    RouterLink,
    ButtonLink,
    ContentUnavailable,
    EmptyState,
    IconDirective,
    TextLink,
    ChurchesMap,
  ],
  selector: 'app-churches-page',
  styleUrl: './churches-page.css',
  templateUrl: './churches-page.html',
})
export class ChurchesPage {
  private readonly service = inject(ChurchService);

  protected readonly churches = this.service.list;
  protected readonly status = this.service.churches.status;
  /** The chosen country's code, or `null` for all of them. */
  protected readonly country = signal<string | null>(null);

  /** Countries in the order their churches appear. */
  protected readonly countries = computed(() => {
    const byCode = new Map<string, ChurchCountry>();
    for (const { country } of this.churches()) {
      byCode.set(country.code, country);
    }
    return [...byCode.values()];
  });
  protected readonly shown = computed(() => {
    const country = this.country();
    return country
      ? this.churches().filter((church) => church.country.code === country)
      : this.churches();
  });
  /** Read out by screen readers after the filter changes. */
  protected readonly resultText = computed(() => {
    const count = this.shown().length;
    return `Showing ${count} ${count === 1 ? 'church' : 'churches'}`; // TODO: i18n
  });

  // TODO: i18n (alt)
  protected readonly headerImage: PageHeaderImage = {
    src: '/images/churches/header-map.webp',
    // TODO: i18n
    alt: 'Map of Europe with Portugal, Spain, Germany and Italy highlighted and a dot on each church',
    // The map sits in the image's right half: keep Iberia and Germany in view on narrow screens
    position: '72% center',
  };
  protected readonly formatMeetingTime = formatMeetingTime;
  protected readonly googleMapsUrl = googleMapsUrl;

  protected retry(): void {
    this.service.churches.reload();
  }
}
