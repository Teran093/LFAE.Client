import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TextLink } from '../../../shared/components/text-link/text-link';
import { ChurchService } from '../../../core/services/church.service';
import { PageHeader, PageHeaderImage } from '../../../shared/components/page-header/page-header';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { formatService, googleMapsUrl } from '../../../shared/utils/churches';
import { ChurchesMap } from './sections/churches-map/churches-map';

/** Every church with its address, service time and directions, a country filter and a map. */
@Component({
  imports: [PageHeader, RouterLink, IconDirective, TextLink, ChurchesMap],
  selector: 'app-churches-page',
  styleUrl: './churches-page.css',
  templateUrl: './churches-page.html',
})
export class ChurchesPage {
  protected readonly churches = inject(ChurchService).all;
  /** The chosen country, or `null` for all of them. */
  protected readonly country = signal<string | null>(null);

  /** Countries in the order their churches appear. */
  protected readonly countries = computed(() => [
    ...new Set(this.churches().map((church) => church.country)),
  ]);
  protected readonly shown = computed(() => {
    const country = this.country();
    return country
      ? this.churches().filter((church) => church.country === country)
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
  protected readonly formatService = formatService;
  protected readonly googleMapsUrl = googleMapsUrl;
}
