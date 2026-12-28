import { computed, Directive, input } from '@angular/core';
import { ImageFraming } from '../../core/models/church';

/**
 * Shows the part of a photo chosen in the dashboard: `<img [appPhotoFraming]="cover.framing">`, with
 * `object-cover` and inside a box with `overflow-hidden`. Only CSS, so the server writes it too.
 */
@Directive({
  selector: 'img[appPhotoFraming]',
  host: {
    '[style.object-position]': 'point()',
    '[style.transform-origin]': 'point()',
    // `scale` and not `transform`, which belongs to the animations (anim-photo-zoom)
    '[style.scale]': 'appPhotoFraming()?.zoom',
  },
})
export class PhotoFraming {
  /** Without one, the photo is centred. */
  public readonly appPhotoFraming = input.required<ImageFraming | undefined>();

  protected readonly point = computed(() => {
    const framing = this.appPhotoFraming();
    return framing && `${framing.focusX}% ${framing.focusY}%`;
  });
}
