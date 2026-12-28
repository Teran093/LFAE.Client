import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PhotoGestures } from './photo-gestures.directive';

@Component({
  imports: [PhotoGestures],
  template: `<div
    appPhotoGestures
    #gestures="photoGestures"
    [class.moving]="gestures.isDragging()"
    (dragged)="events.push($event)"
    (pinched)="events.push($event)"
  ></div>`,
})
class Host {
  public readonly events: unknown[] = [];
}

describe('PhotoGestures', () => {
  let fixture: ComponentFixture<Host>;
  let area: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    area = (fixture.nativeElement as HTMLElement).querySelector('div')!;
    // jsdom has no pointer capture
    area.setPointerCapture = () => undefined;
  });

  function point(type: string, x: number, y: number, pointerId = 1, button = 0): void {
    const isPrimary = pointerId !== 2;
    area.dispatchEvent(
      new PointerEvent(type, { clientX: x, clientY: y, pointerId, button, isPrimary }),
    );
    fixture.detectChanges();
  }

  it('tells each step of a drag, only while the button is down', () => {
    point('pointermove', 5, 5);
    point('pointerdown', 10, 10);
    point('pointermove', 15, 12);
    expect(area.classList).toContain('moving');
    point('pointermove', 15, 20);
    point('pointerup', 15, 20);
    point('pointermove', 40, 40);
    expect(fixture.componentInstance.events).toEqual([
      { x: 5, y: 2 },
      { x: 0, y: 8 },
    ]);
    expect(area.classList).not.toContain('moving');
  });

  it('tells how much two fingers open, and the point between them', () => {
    point('pointerdown', 0, 0, 1);
    point('pointerdown', 100, 0, 2);
    point('pointermove', 200, 0, 2);
    expect(fixture.componentInstance.events).toEqual([
      { ratio: 2, middle: { x: 100, y: 0 } },
      { x: 50, y: 0 },
    ]);
  });

  it('forgets a finger that never told that it ended', () => {
    point('pointerdown', 0, 0, 1);
    point('pointerdown', 50, 0, 3);
    point('pointermove', 60, 0, 3);
    expect(fixture.componentInstance.events).toEqual([{ x: 10, y: 0 }]);
  });

  it('ignores the right button', () => {
    point('pointerdown', 0, 0, 1, 2);
    point('pointermove', 9, 9);
    expect(fixture.componentInstance.events).toEqual([]);
  });
});
