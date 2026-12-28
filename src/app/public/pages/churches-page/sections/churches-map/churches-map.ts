import { Component, computed, input } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { ChurchSummary } from '../../../../../core/models/church';
import { injectGsap } from '../../../../../shared/utils/gsap';

/*
 * The base map (public/images/churches/overview-map.svg) was drawn once from Natural Earth data
 * with d3-geo: a Mercator projection fitted to 600×450 units. These are its scale and offset, so
 * the dots land on the same spot without shipping d3 and the world data to the browser.
 */
const MAP_WIDTH = 600;
const MAP_HEIGHT = 450;
const SCALE = 1191.1372743621432;
const OFFSET_X = 263.6187822585117;
const OFFSET_Y = 1253.1546545896388;

/** Mercator projection: longitude and latitude in degrees to map units. */
function project(lat: number, lng: number): { x: number; y: number } {
  const toRadians = Math.PI / 180;
  const x = SCALE * lng * toRadians + OFFSET_X;
  const y = OFFSET_Y - SCALE * Math.log(Math.tan(Math.PI / 4 + (lat * toRadians) / 2));
  return { x: Math.round(x), y: Math.round(y) };
}

/** Overview map of Portugal, Spain, Germany and Italy at night, with one light per church. */
@Component({
  imports: [NgOptimizedImage],
  selector: 'app-churches-map',
  styleUrl: './churches-map.css',
  templateUrl: './churches-map.html',
  host: { class: 'block' },
})
export class ChurchesMap {
  public churches = input.required<ChurchSummary[]>();
  /** Code of the country whose lights stay bright; the others fade. `null` keeps every dot bright. */
  public country = input<string | null>(null);
  /** Slug of the church whose light turns on, with the name of its city. */
  public highlighted = input<string | null>(null);

  protected readonly viewBox = `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`;
  /** The churches with a position inside the drawn area: the map shows only part of Europe. */
  protected readonly dots = computed(() =>
    this.churches().flatMap(({ slug, city, country, latitude, longitude }) => {
      if (latitude === null || longitude === null) {
        return [];
      }
      const { x, y } = project(latitude, longitude);
      const isInside = x >= 0 && x <= MAP_WIDTH && y >= 0 && y <= MAP_HEIGHT;
      return isInside ? [{ slug, city, country: country.code, x, y }] : [];
    }),
  );
  protected readonly litDot = computed(() =>
    this.dots().find((dot) => dot.slug === this.highlighted()),
  );
  /** The map is an image to screen readers: its label lists the cities. */
  protected readonly label = computed(() => {
    const cities = new Intl.ListFormat('en', { type: 'conjunction' }).format(
      this.dots().map((dot) => dot.city),
    );
    return `Map of our churches in ${cities}.`; // TODO: i18n
  });

  constructor() {
    injectGsap(({ gsap }) => {
      // The dots appear one after another, as if the churches were being placed on the map
      gsap.from('.map-dot', {
        scale: 0,
        transformOrigin: '50% 50%',
        duration: 0.5,
        ease: 'back.out(2)',
        stagger: 0.08,
        scrollTrigger: { trigger: '.map-frame', once: true },
      });
    });
  }

  /** The lights step back for the chosen country, and for the church being pointed at. */
  protected brightness(dot: { slug: string; country: string }): number {
    if (this.country() && this.country() !== dot.country) {
      return 0.2;
    }
    const lit = this.litDot();
    return lit && lit.slug !== dot.slug ? 0.5 : 1;
  }
}
