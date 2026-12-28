import { NgOptimizedImage } from '@angular/common';
import { Component, computed, ElementRef, input, signal, viewChild } from '@angular/core';
import { Photo } from '../../../core/models/church';
import { IconDirective } from '../../directives/icon.directive';
import { PhotoLoading } from '../../directives/photo-loading.directive';
import { FIT, MAX_SCALE, nextScale, panBy, PhotoBox, PhotoView, zoomAt } from './photo-zoom';

interface Point {
  x: number;
  y: number;
}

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
  imports: [IconDirective, NgOptimizedImage, PhotoLoading],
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
  /** While a finger or the mouse moves the photo, it follows with no transition. */
  protected readonly isDragging = signal(false);

  /** The fingers (or the mouse button) on the photo now. */
  private readonly pointers = new Map<number, Point>();
  /** Where a possible swipe began; null when it can't be one (zoomed, or two fingers). */
  private swipeStart: Point | null = null;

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
    this.pointers.clear();
    this.isDragging.set(false);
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

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) {
      return;
    }
    // The photo keeps following a pointer that leaves the stage
    this.stage().nativeElement.setPointerCapture(event.pointerId);
    this.pointers.set(event.pointerId, this.fromCentre(event));
    const isSwipe =
      this.pointers.size === 1 && this.view().scale === 1 && event.pointerType !== 'mouse';
    this.swipeStart = isSwipe ? this.fromCentre(event) : null;
  }

  protected onPointerMove(event: PointerEvent): void {
    const before = this.pointers.get(event.pointerId);
    if (!before) {
      return;
    }
    this.isDragging.set(true);
    const now = this.fromCentre(event);
    const other = [...this.pointers].find(([id]) => id !== event.pointerId)?.[1];
    this.pointers.set(event.pointerId, now);
    if (other) {
      const ratio = distance(now, other) / Math.max(1, distance(before, other));
      this.zoomTo(this.view().scale * ratio, middle(now, other));
      // Two fingers also move the photo: half of what one of them moves
      this.pan((now.x - before.x) / 2, (now.y - before.y) / 2);
    } else {
      this.pan(now.x - before.x, now.y - before.y);
    }
  }

  protected onPointerEnd(event: PointerEvent): void {
    this.pointers.delete(event.pointerId);
    this.isDragging.set(this.pointers.size > 0);
    const start = this.swipeStart;
    this.swipeStart = null;
    if (start && event.type === 'pointerup') {
      const { x, y } = this.fromCentre(event);
      const moved = x - start.x;
      if (Math.abs(moved) > SWIPE_DISTANCE && Math.abs(moved) > Math.abs(y - start.y)) {
        this.move(moved < 0 ? 1 : -1);
      }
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

  private pan(x: number, y: number): void {
    const box = this.box();
    if (box) {
      this.view.update((view) => panBy(view, x, y, box));
    }
  }

  private box(): PhotoBox | null {
    const photo = this.photo();
    return photo ? { photo, stage: this.stage().nativeElement.getBoundingClientRect() } : null;
  }

  private fromCentre({ clientX, clientY }: MouseEvent): Point {
    const { left, top, width, height } = this.stage().nativeElement.getBoundingClientRect();
    return { x: clientX - left - width / 2, y: clientY - top - height / 2 };
  }
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function middle(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
