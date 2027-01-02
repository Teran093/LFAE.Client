import { Component, computed, input } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ImageFraming } from '../../../core/models/church';
import { PhotoFraming } from '../../directives/photo-framing.directive';
import { PhotoLoading } from '../../directives/photo-loading.directive';
import { injectGsap } from '../../utils/gsap';
import { driftOnScroll } from '../../utils/motion';

/** A link in the breadcrumb trail, between "Home" and the current page. */
export interface Crumb {
  label: string;
  link: string;
}

/**
 * Optional photo behind the header. A fixed photo has a `position` (a CSS `object-position` value), and
 * one from the dashboard a `framing`.
 */
export interface PageHeaderImage {
  src: string;
  alt: string;
  position?: string;
  framing?: ImageFraming;
}

/** An event's poster, whole and beside the text: a text over another would be hard to read. */
export interface PageHeaderPoster {
  src: string;
  alt: string;
  /** Width divided by height, from eventListRatio(). */
  ratio: number;
  framing?: ImageFraming;
}

/**
 * The navy header every inner page starts with: breadcrumbs, the page's only `<h1>`, an optional
 * intro and photo. Projected content (e.g. buttons) goes under the intro. The inner-page version
 * of the home hero: same photo zoom and crown drift; the heading (the LCP) is never animated.
 */
@Component({
  imports: [NgOptimizedImage, PhotoFraming, PhotoLoading, RouterLink],
  selector: 'app-page-header',
  templateUrl: './page-header.html',
  host: { class: 'block' },
})
export class PageHeader {
  public heading = input.required<string>();
  public intro = input<string>();
  /** Crumbs between "Home" and this page. Leave empty for pages right under Home. */
  public crumbs = input<Crumb[]>([]);
  public image = input<PageHeaderImage>();
  /** Instead of `image`. Under the text on small screens. */
  public poster = input<PageHeaderPoster>();
  /** Shorter than the screen, for pages whose content visitors come straight for. */
  public compact = input(false);

  /** The faint crown. Over a compact header's photo it would cover the people. */
  protected readonly hasCrown = computed(() => !this.compact() || !this.image());

  constructor() {
    // The crown drifts down slower than the page scrolls, as in the home hero
    injectGsap(({ gsap }) => {
      if (this.hasCrown()) {
        driftOnScroll(gsap, '.header-crown', '.page-header');
      }
    });
  }
}
