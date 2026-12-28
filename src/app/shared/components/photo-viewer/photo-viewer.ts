import { NgOptimizedImage } from '@angular/common';
import { Component, computed, ElementRef, input, signal, viewChild } from '@angular/core';
import { Photo } from '../../../core/models/church';
import { IconDirective } from '../../directives/icon.directive';
import { PhotoLoading } from '../../directives/photo-loading.directive';
import { Pinch, PhotoGestures, Point } from '../../directives/photo-gestures.directive';
import { FIT, MAX_SCALE, nextScale, panBy, PhotoBox, PhotoView, zoomAt } from './photo-zoom';

/** How far the arrow keys move a zoomed photo, in px. */
const KEY_STEP = 80;
/** A shorter sideways move is a tap, not a swipe. */
const SWIPE_DISTANCE = 50;

/**
 * Photos in full screen, one at a time and with zoom: `<app-photo-viewer #viewer [photos]="…">`
 * and `viewer.open(index)`. A native modal `<dialog>`: the browser keeps the focus inside, closes
 * it with Esc and gives the focus back to the photo that opened it.
 *
 * Zoom: buttons, + - 0, double click, mouse wheel or two fingers.
 */
@Component({
  imports: [IconDirective, NgOptimizedImage, PhotoGestures, PhotoLoading],
  selector: 'app-photo-viewer',
  styleUrl: './photo-viewer.css',
  templateUrl: './photo-viewer.html',
  host: {
    // Keys bubble here from the dialog, which has the focus inside while it is open
    '(keydown)': 'onKey($event)',
    // Turning the phone changes the edges of the photo
    '(window:resize)': 'view.set(whole)',
  },
})
export class PhotoViewer {
  public readonly photos = input.required<Photo[]>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly closeButton = viewChild.required<ElementRef<HTMLButtonElement>>('closeButton');
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');

  protected readonly index = signal<number | null>(null);
  protected readonly photo = computed(() => {
    const index = this.index();
    return index === null ? undefined : this.photos()[index];
  });
  protected readonly whole = FIT;
  protected readonly maxScale = MAX_SCALE;
  protected readonly view = signal<PhotoView>(FIT);
  protected readonly percent = computed(() => `${Math.round(this.view().scale * 100)}%`);
  protected readonly transform = computed(() => {
    const { scale, x, y } = this.view();
    return `translate(${x}px, ${y}px) scale(${scale})`;
  });
  /** Where a possible swipe began; null when it can't be one (zoomed, or two fingers). */
  protected swipeStart: Point | null = null;

  /** Only called from a click, so it never runs on the server. */
  public open(index: number): void {
    this.show(index);
    this.dialog().nativeElement.showModal();
    this.closeButton().nativeElement.focus();
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected onClosed(): void {
    this.index.set(null);
  }

  /** The next (1) or previous (-1) photo, going round at both ends. */
  protected move(direction: 1 | -1): void {
    const total = this.photos().length;
    if (total > 1) {
      this.show(((this.index() ?? 0) + direction + total) % total);
    }
  }

  protected zoom(direction: 1 | -1): void {
    this.zoomTo(nextScale(this.view().scale, direction));
  }

  protected onDoubleClick(event: MouseEvent): void {
    this.zoomTo(this.view().scale > 1 ? 1 : 2, this.fromCentre(event));
  }

  protected onWheel(event: WheelEvent): void {
    event.preventDefault();
    this.zoomTo(this.view().scale * Math.exp(-event.deltaY * 0.002), this.fromCentre(event));
  }

  protected onKey(event: KeyboardEvent): void {
    // Ctrl and + is the browser's own zoom
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const actions: Record<string, () => void> = {
      ArrowLeft: () => this.arrow(-1, 0),
      ArrowRight: () => this.arrow(1, 0),
      ArrowUp: () => this.arrow(0, -1),
      ArrowDown: () => this.arrow(0, 1),
      '+': () => this.zoom(1),
      '=': () => this.zoom(1),
      '-': () => this.zoom(-1),
      '0': () => this.view.set(FIT),
    };
    if (Object.hasOwn(actions, event.key)) {
      event.preventDefault();
      actions[event.key]();
    }
  }

  /** With the photo whole, a finger moving sideways goes to the next one. */
  protected onPointerDown(event: PointerEvent): void {
    const isSwipe = event.isPrimary && this.view().scale === 1 && event.pointerType !== 'mouse';
    this.swipeStart = isSwipe ? this.fromCentre(event) : null;
  }

  protected onPointerUp(event: PointerEvent): void {
    const start = this.swipeStart;
    this.swipeStart = null;
    if (start) {
      const { x, y } = this.fromCentre(event);
      const moved = x - start.x;
      if (Math.abs(moved) > SWIPE_DISTANCE && Math.abs(moved) > Math.abs(y - start.y)) {
        this.move(moved < 0 ? 1 : -1);
      }
    }
  }

  protected onPinch({ ratio, middle }: Pinch): void {
    this.zoomTo(
      this.view().scale * ratio,
      this.fromCentre({ clientX: middle.x, clientY: middle.y }),
    );
  }

  protected pan(x: number, y: number): void {
    const box = this.box();
    if (box) {
      this.view.update((view) => panBy(view, x, y, box));
    }
  }

  private show(index: number): void {
    this.view.set(FIT);
    this.index.set(index);
  }

  /** An arrow key: moves over a zoomed photo, or else goes to another one. */
  private arrow(x: -1 | 0 | 1, y: -1 | 0 | 1): void {
    if (this.view().scale > 1) {
      this.pan(-x * KEY_STEP, -y * KEY_STEP);
    } else if (x !== 0) {
      this.move(x);
    }
  }

  private zoomTo(scale: number, point: Point = { x: 0, y: 0 }): void {
    const box = this.box();
    if (box) {
      this.view.update((view) => zoomAt(view, scale, point, box));
    }
  }

  private box(): PhotoBox | null {
    const photo = this.photo();
    return photo ? { photo, stage: this.stage().nativeElement.getBoundingClientRect() } : null;
  }

  private fromCentre({ clientX, clientY }: Pick<MouseEvent, 'clientX' | 'clientY'>): Point {
    const { left, top, width, height } = this.stage().nativeElement.getBoundingClientRect();
    return { x: clientX - left - width / 2, y: clientY - top - height / 2 };
  }
}
