import { afterNextRender, Directive, ElementRef, inject, signal } from '@angular/core';

/**
 * Tells whether a photo is still downloading, to show a `.photo-loading` box in its place:
 * `<img appPhotoLoading #photo="photoLoading">` and `@if (photo.loading())`.
 */
@Directive({
  selector: 'img[appPhotoLoading]',
  exportAs: 'photoLoading',
  host: {
    '(load)': 'loading.set(false)',
    // The browser shows the alt text instead
    '(error)': 'loading.set(false)',
  },
})
export class PhotoLoading {
  public readonly loading = signal(true);

  constructor() {
    const img = inject<ElementRef<HTMLImageElement>>(ElementRef).nativeElement;
    // The server's page may finish the photo before Angular listens to its events
    afterNextRender(() => {
      if (img.complete) {
        this.loading.set(false);
      }
    });
  }
}
