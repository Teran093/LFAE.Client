import { Component, computed, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { ImageFraming } from '../../../core/models/church';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { PhotoFraming } from '../../../shared/directives/photo-framing.directive';
import { PhotoGestures, Point } from '../../../shared/directives/photo-gestures.directive';
import {
  CENTRED,
  COVER_RATIOS,
  coveredSize,
  eventListRatio,
  hasSameFraming,
  isPoster,
  MAX_FRAMING_ZOOM,
  moveFraming,
  zoomFraming,
} from '../../../shared/utils/photo-framing';

/** How much each press of the zoom buttons changes. */
const ZOOM_STEP = 0.1;

/** Gives each dialog its own ids, as a page can hold several. */
let nextId = 0;

/** Whose cover it is: the website shows a church's and an event's in different shapes. */
export type CoverSubject = 'church' | 'event';

/** One of the shapes the website shows a cover in. */
interface Preview {
  name: string;
  ratio: number;
  kind: keyof typeof COVER_RATIOS;
}

// TODO: i18n
const PAGE_PREVIEWS: Preview[] = [
  { name: 'Computer', ratio: COVER_RATIOS.computer, kind: 'computer' },
  { name: 'Phone', ratio: COVER_RATIOS.phone, kind: 'phone' },
];
const CHURCH_LIST: Preview = { name: 'List of churches', ratio: COVER_RATIOS.list, kind: 'list' };

/**
 * Chooses which part of a cover stays in view, in a native modal <dialog>: `open(url, framing)`, and
 * (framed) gives the new one. The photo is never cropped, so it can be changed at any time. It sends
 * nothing: the page keeps it until the church or the event is saved.
 */
@Component({
  imports: [Button, IconDirective, PhotoFraming, PhotoGestures],
  selector: 'app-photo-framing-dialog',
  templateUrl: './photo-framing-dialog.html',
  styleUrl: './photo-framing-dialog.css',
  // Out of the page's flow: the dialog opens in the top layer, and the host would add a gap
  host: { class: 'absolute' },
})
export class PhotoFramingDialog {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly zoomSlider = viewChild.required<ElementRef<HTMLInputElement>>('zoomSlider');

  public readonly subject = input.required<CoverSubject>();
  public readonly framed = output<ImageFraming>();

  protected readonly id = `photo-framing-${nextId++}`;
  protected readonly previews = computed(() => {
    if (this.subject() === 'church') {
      return [...PAGE_PREVIEWS, CHURCH_LIST];
    }
    // A poster is shown whole everywhere, with nothing over it
    return this.isPoster()
      ? [{ ...this.eventList(), name: 'Everywhere on the website' }]
      : [...PAGE_PREVIEWS, this.eventList()];
  });
  protected readonly isPoster = computed(() => {
    const ratio = this.photoRatio();
    return this.subject() === 'event' && ratio !== null && isPoster(ratio);
  });
  protected readonly frameWidth: Record<Preview['kind'], string> = {
    computer: 'w-full',
    phone: 'w-36 lg:w-full',
    list: 'w-full max-w-60',
  };
  /** The veils of a compact app-page-header: change them together. */
  protected readonly veil: Record<Preview['kind'], string | null> = {
    computer: 'bg-linear-to-r from-primary/85 via-primary/70 via-50% to-primary/0 to-80%',
    phone: 'bg-linear-to-t from-primary/85 via-primary/75 to-primary/70',
    list: null,
  };
  protected readonly maxZoom = MAX_FRAMING_ZOOM;
  protected readonly zoomStep = ZOOM_STEP;

  protected readonly url = signal<string | null>(null);
  protected readonly framing = signal<ImageFraming>(CENTRED);
  protected readonly zoomPercent = computed(() => `${Math.round(this.framing().zoom * 100)}%`);
  /** Width divided by height; null until the photo has loaded. */
  private readonly photoRatio = signal<number | null>(null);
  /** The home and the lists show each event's cover in its own shape, known once the photo has loaded. */
  private readonly eventList = computed<Preview>(() => ({
    name: 'Home and lists of events',
    ratio: eventListRatio(this.photoRatio() ?? COVER_RATIOS.list),
    kind: 'list',
  }));
  /** The framing when the dialog opened, to know whether something is different. */
  private startedWith = CENTRED;

  public open(url: string, framing: ImageFraming): void {
    this.photoRatio.set(null);
    this.url.set(url);
    this.framing.set(framing);
    this.startedWith = framing;
    this.dialog().nativeElement.showModal();
    // The browser would choose "Close"
    this.zoomSlider().nativeElement.focus();
  }

  /** Whether closing now would lose a change. */
  public hasChanges(): boolean {
    return this.dialog().nativeElement.open && !hasSameFraming(this.framing(), this.startedWith);
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  /** Drops the images: the browser tells their size when they load, and only once for each. */
  protected onClosed(): void {
    this.url.set(null);
  }

  protected accept(): void {
    this.close();
    this.framed.emit(this.framing());
  }

  protected reset(): void {
    this.framing.set(CENTRED);
  }

  protected onPhotoLoaded({ target }: Event): void {
    const { naturalWidth, naturalHeight } = target as HTMLImageElement;
    this.photoRatio.set(naturalWidth / naturalHeight);
  }

  protected drag({ x, y }: Point, frame: HTMLElement, { ratio }: Preview): void {
    const photoRatio = this.photoRatio();
    if (photoRatio) {
      const { width, height } = frame.getBoundingClientRect();
      const size = coveredSize(photoRatio, ratio, this.framing().zoom);
      this.framing.update((framing) => moveFraming(framing, x / width, y / height, size));
    }
  }

  protected zoomTo(zoom: number): void {
    this.framing.update((framing) => zoomFraming(framing, zoom));
  }

  /** The sliders do the same as dragging, for the keyboard and for people who can't drag. */
  protected slide(side: 'focusX' | 'focusY', event: Event): void {
    const value = valueOf(event);
    this.framing.update((framing) => ({ ...framing, [side]: value }));
  }

  protected slideZoom(event: Event): void {
    this.zoomTo(valueOf(event));
  }

  /** Where the whole photo is around its box, to show what the box hides; null until it has loaded. */
  protected wholePhoto({
    ratio,
  }: Preview): Record<'left' | 'top' | 'width' | 'height', number> | null {
    const photoRatio = this.photoRatio();
    if (!photoRatio) {
      return null;
    }
    const { focusX, focusY, zoom } = this.framing();
    const { width, height } = coveredSize(photoRatio, ratio, zoom);
    return {
      left: (1 - width) * focusX,
      top: (1 - height) * focusY,
      width: width * 100,
      height: height * 100,
    };
  }
}

function valueOf(event: Event): number {
  return Number((event.target as HTMLInputElement).value);
}
