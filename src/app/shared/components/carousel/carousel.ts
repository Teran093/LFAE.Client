import { Component, computed, input, signal, viewChild } from '@angular/core';
import { EmblaCarouselDirective } from 'embla-carousel-angular';
import { EmblaEventType, EmblaOptionsType } from 'embla-carousel';
import { Button } from '../button/button';
import { IconDirective } from '../../directives/icon.directive';

/**
 * Horizontal carousel (Embla) with Previous/Next buttons. Each projected element is a slide:
 * give it `role="listitem"`. No autoplay; the buttons hide when every slide fits.
 *
 * Slide width: 85% on phones (the next slide peeks in), 50% on tablets, 33% on desktop.
 */
@Component({
  imports: [EmblaCarouselDirective, Button, IconDirective],
  selector: 'app-carousel',
  styleUrl: './carousel.css',
  templateUrl: './carousel.html',
  host: {
    role: 'region',
    'aria-roledescription': 'carousel',
    '[attr.aria-label]': 'label()',
  },
})
export class Carousel {
  /** Accessible name of the carousel, e.g. "Upcoming events". */
  public label = input.required<string>();
  /** Light buttons, for carousels on dark (navy) backgrounds. */
  public onDark = input<boolean>(false);

  protected buttonVariant = computed(() => (this.onDark() ? 'surface' : 'primary'));
  protected readonly options: EmblaOptionsType = { align: 'start', containScroll: 'trimSnaps' };
  protected readonly events: EmblaEventType[] = ['init', 'reInit', 'select', 'resize'];

  private embla = viewChild.required(EmblaCarouselDirective);
  protected canGoBack = signal(false);
  protected canGoForward = signal(false);
  protected hasNavigation = computed(() => this.canGoBack() || this.canGoForward());

  protected updateButtons(): void {
    const api = this.embla().emblaApi;
    if (!api) {
      return;
    }
    this.canGoBack.set(api.canScrollPrev());
    this.canGoForward.set(api.canScrollNext());
  }

  protected previous(): void {
    this.embla().goToPrev();
  }

  protected next(): void {
    this.embla().goToNext();
  }

  /**
   * Keyboard users tabbing into a hidden slide: show it through Embla. The browser scrolls the
   * clipped viewport by itself to reveal the focus, which Embla doesn't know about, so that
   * native scroll is undone first.
   */
  protected showFocusedSlide(event: FocusEvent): void {
    const api = this.embla().emblaApi;
    if (!api) {
      return;
    }
    const viewport = api.rootNode();
    viewport.scrollLeft = 0;

    const slides = api.slideNodes();
    const index = slides.findIndex((slide) => slide.contains(event.target as Node));
    if (index < 0) {
      return;
    }
    const slide = slides[index].getBoundingClientRect();
    const frame = viewport.getBoundingClientRect();
    if (slide.left < frame.left || slide.right > frame.right) {
      this.embla().goTo(index);
    }
  }
}
