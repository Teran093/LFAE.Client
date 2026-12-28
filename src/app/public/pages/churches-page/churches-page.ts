import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgOptimizedImage } from '@angular/common';
import { TextLink } from '../../../shared/components/text-link/text-link';
import { ChurchCountry, ChurchSummary } from '../../../core/models/church';
import { ChurchService } from '../../../core/services/church.service';
import { ButtonLink } from '../../../shared/components/button-link/button-link';
import { ContentUnavailable } from '../../../shared/components/content-unavailable/content-unavailable';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { PageHeader, PageHeaderImage } from '../../../shared/components/page-header/page-header';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { PhotoFraming } from '../../../shared/directives/photo-framing.directive';
import { PhotoLoading } from '../../../shared/directives/photo-loading.directive';
import { formatMeetingTime, googleMapsUrl } from '../../../shared/utils/churches';
import { ChurchesMap } from './sections/churches-map/churches-map';

/** The churches by country: photo, address, meetings and directions, with a filter and a map. */
@Component({
  imports: [
    NgOptimizedImage,
    PhotoFraming,
    PhotoLoading,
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

  /** Slug of the church being pointed at or focused: the map lights up its dot. */
  protected readonly highlighted = signal<string | null>(null);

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
  /** The shown churches under their country, in the order the API sends them. */
  protected readonly groups = computed(() => {
    const byCode = new Map<string, { country: ChurchCountry; churches: ChurchSummary[] }>();
    for (const church of this.shown()) {
      const group = byCode.get(church.country.code);
      if (group) {
        group.churches.push(church);
      } else {
        byCode.set(church.country.code, { country: church.country, churches: [church] });
      }
    }
    return [...byCode.values()];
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
