import { Directive, ElementRef, inject, output, signal } from '@angular/core';

/** A point of the screen, or a distance, in px. */
export interface Point {
  x: number;
  y: number;
}

/** Two fingers opening (more than 1) or closing (less), and the point between them. */
export interface Pinch {
  ratio: number;
  middle: Point;
}

/**
 * Moving a photo with the mouse or a finger, and zooming it with two: `<div appPhotoGestures
 * (dragged)="…" (pinched)="…">`. It only tells what the hand does; the element decides what to do.
 * Give it `touch-none`, or the page would scroll instead.
 */
@Directive({
  selector: '[appPhotoGestures]',
  exportAs: 'photoGestures',
  host: {
    '(pointerdown)': 'onDown($event)',
    '(pointermove)': 'onMove($event)',
    '(pointerup)': 'onEnd($event)',
    '(pointercancel)': 'onEnd($event)',
  },
})
export class PhotoGestures {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** How far the photo moved since the last time. */
  public readonly dragged = output<Point>();
  public readonly pinched = output<Pinch>();
  /** While the hand moves the photo, it should follow with no transition. */
  public readonly isDragging = signal(false);

  /** The fingers (or the mouse button) on the photo now. */
  private readonly pointers = new Map<number, Point>();

  protected onDown(event: PointerEvent): void {
    if (event.button !== 0) {
      return;
    }
    // The first finger: any other left here never told that it ended (the dialog closed meanwhile)
    if (event.isPrimary) {
      this.pointers.clear();
    }
    // The photo keeps following a pointer that leaves the element
    this.element.setPointerCapture(event.pointerId);
    this.pointers.set(event.pointerId, pointOf(event));
  }

  protected onMove(event: PointerEvent): void {
    const before = this.pointers.get(event.pointerId);
    if (!before) {
      return;
    }
    this.isDragging.set(true);
    const now = pointOf(event);
    const other = [...this.pointers].find(([id]) => id !== event.pointerId)?.[1];
    this.pointers.set(event.pointerId, now);
    const moved = { x: now.x - before.x, y: now.y - before.y };
    if (other) {
      const ratio = distance(now, other) / Math.max(1, distance(before, other));
      this.pinched.emit({ ratio, middle: middleOf(now, other) });
      // Two fingers also move the photo: half of what one of them moves
      this.dragged.emit({ x: moved.x / 2, y: moved.y / 2 });
    } else {
      this.dragged.emit(moved);
    }
  }

  protected onEnd(event: PointerEvent): void {
    this.pointers.delete(event.pointerId);
    this.isDragging.set(this.pointers.size > 0);
  }
}

function pointOf({ clientX, clientY }: PointerEvent): Point {
  return { x: clientX, y: clientY };
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function middleOf(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
