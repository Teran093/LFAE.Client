import { Component, computed, input, linkedSignal } from '@angular/core';
import { ImageFraming } from '../../../core/models/church';
import { PhotoFraming } from '../../../shared/directives/photo-framing.directive';
import { COVER_RATIOS, eventListRatio, isPoster } from '../../../shared/utils/photo-framing';
import { CoverSubject } from '../photo-framing-dialog/photo-framing-dialog';

/** A cover as the website shows it on a computer, at the top of the page of its church or event. */
@Component({
  imports: [PhotoFraming],
  selector: 'app-cover-preview',
  // <img>, not NgOptimizedImage: these addresses are temporary or come from the API
  template: `<img
    [src]="url()"
    [alt]="alt()"
    class="size-full object-cover"
    [appPhotoFraming]="framing()"
    (load)="onLoad($event)"
  />`,
  host: {
    class: 'block aspect-(--ratio) w-full overflow-hidden rounded-lg bg-select',
    '[class.max-w-3xl]': '!isPoster()',
    '[class.max-w-56]': 'isPoster()',
    '[style.--ratio]': 'ratio()',
  },
})
export class CoverPreview {
  public readonly subject = input.required<CoverSubject>();
  public readonly url = input.required<string>();
  public readonly framing = input.required<ImageFraming | undefined>();
  public readonly alt = input('');

  /** Width divided by height; null until each photo has loaded. */
  private readonly photoRatio = linkedSignal<string, number | null>({
    source: this.url,
    computation: () => null,
  });
  protected readonly isPoster = computed(() => {
    const ratio = this.photoRatio();
    return this.subject() === 'event' && ratio !== null && isPoster(ratio);
  });
  protected readonly ratio = computed(() =>
    this.isPoster() ? eventListRatio(this.photoRatio()!) : COVER_RATIOS.computer,
  );

  protected onLoad({ target }: Event): void {
    const { naturalWidth, naturalHeight } = target as HTMLImageElement;
    this.photoRatio.set(naturalWidth / naturalHeight);
  }
}
