import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ImageFraming } from '../../../core/models/church';
import { CENTRED } from '../../../shared/utils/photo-framing';
import { PhotoFramingDialog } from './photo-framing-dialog';

describe('PhotoFramingDialog', () => {
  let fixture: ComponentFixture<PhotoFramingDialog>;
  let host: HTMLElement;
  let framed: ImageFraming[];

  beforeAll(() => {
    // jsdom has no modal dialogs
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  function open(framing: ImageFraming = CENTRED): void {
    fixture = TestBed.createComponent(PhotoFramingDialog);
    fixture.componentRef.setInput('subject', 'church');
    host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    framed = [];
    fixture.componentInstance.framed.subscribe((value) => framed.push(value));
    fixture.detectChanges();
    fixture.componentInstance.open('photo.webp', framing);
    fixture.detectChanges();
  }

  function press(name: string): void {
    [...host.querySelectorAll('button')]
      .find((button) => button.textContent!.trim() === name)!
      .click();
    fixture.detectChanges();
  }

  function slide(id: string, value: number): void {
    const slider = host.querySelector<HTMLInputElement>(`[id$=-${id}]`)!;
    slider.value = `${value}`;
    slider.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  /** Loads a 3:2 photo and drags it (x, y) px in one of the previews, 300 px wide. */
  function drag(preview: 'Computer' | 'Phone', x: number, y: number): void {
    const photo = host.querySelector<HTMLImageElement>('img')!;
    Object.defineProperties(photo, {
      naturalWidth: { value: 1500 },
      naturalHeight: { value: 1000 },
    });
    photo.dispatchEvent(new Event('load'));
    const stage = [...host.querySelectorAll('figure')]
      .find((figure) => figure.textContent!.includes(preview))!
      .querySelector<HTMLElement>('.stage')!;
    const height = preview === 'Computer' ? 112.5 : 375;
    stage.setPointerCapture = () => undefined;
    stage.firstElementChild!.getBoundingClientRect = () => new DOMRect(0, 0, 300, height);
    const point = (type: string, clientX: number, clientY: number) =>
      stage.dispatchEvent(new PointerEvent(type, { clientX, clientY, isPrimary: true }));
    point('pointerdown', 0, 0);
    point('pointermove', x, y);
    point('pointerup', x, y);
    fixture.detectChanges();
  }

  it('shows the photo as it is framed, in every preview', () => {
    open({ focusX: 30, focusY: 20, zoom: 1.4 });
    const photos = [...host.querySelectorAll<HTMLImageElement>('img')];
    expect(photos).toHaveLength(3);
    for (const { style } of photos) {
      expect(style.getPropertyValue('object-position')).toBe('30% 20%');
      expect(style.scale).toBe('1.4');
    }
  });

  it("shows an event's cover in the home and the lists too", () => {
    open();
    fixture.componentRef.setInput('subject', 'event');
    fixture.detectChanges();
    const names = [...host.querySelectorAll('figcaption')].map((name) => name.textContent);
    expect(names).toEqual(['Computer', 'Phone', 'Home and lists of events']);
  });

  it('shows a poster in its own shape in the list and in its page, as the website does', () => {
    open();
    fixture.componentRef.setInput('subject', 'event');
    fixture.detectChanges();
    const photo = host.querySelector<HTMLImageElement>('img')!;
    Object.defineProperties(photo, {
      naturalWidth: { value: 1000 },
      naturalHeight: { value: 1250 },
    });
    photo.dispatchEvent(new Event('load'));
    fixture.detectChanges();
    const list = [...host.querySelectorAll('figure')].at(-1)!;
    // It is shown whole in every page, so one preview is enough
    const names = [...host.querySelectorAll('figcaption')].map((name) => name.textContent);
    expect(names).toEqual(['Everywhere on the website']);
    // The whole poster fits its box: nothing is hidden at any side
    const { width, height } = list.querySelector<HTMLElement>('.hidden-part')!.style;
    expect([width, height]).toEqual(['100%', '100%']);
  });

  it('moves the photo with the hand, only to the sides that hide something', () => {
    open();
    // The phone hides the photo's sides, and the computer its top and bottom
    drag('Phone', 60, 30);
    drag('Computer', 60, 30);
    press('Done');
    expect(framed).toHaveLength(1);
    expect(framed[0].focusX).toBeLessThan(50);
    expect(framed[0].focusY).toBeLessThan(50);
    expect(framed[0].focusX).toBe(27.14);
  });

  it('does the same with the sliders, for who cannot drag', () => {
    open();
    slide('x', 10);
    slide('y', 90);
    slide('zoom', 1.5);
    press('Zoom in');
    expect(host.querySelector('[id$=-zoom]')!.getAttribute('aria-valuetext')).toBe('160%');
    press('Done');
    expect(framed).toEqual([{ focusX: 10, focusY: 90, zoom: 1.6 }]);
    expect(host.querySelector('dialog')!.open).toBe(false);
  });

  it('can move the photo again the next time it opens', () => {
    open();
    drag('Phone', 60, 0);
    const before = host.querySelector('img.size-full');
    press('Cancel');
    host.querySelector('dialog')!.dispatchEvent(new Event('close'));
    fixture.detectChanges();
    fixture.componentInstance.open('photo.webp', CENTRED);
    fixture.detectChanges();
    // The browser only tells that a photo has loaded once, so it needs a new image
    expect(host.querySelector('img.size-full')).not.toBe(before);
  });

  it('stops zooming at twice the size', () => {
    open({ ...CENTRED, zoom: 2 });
    press('Zoom in');
    expect(host.querySelector<HTMLInputElement>('[id$=-zoom]')!.value).toBe('2');
  });

  it('goes back to the middle with Reset', () => {
    open({ focusX: 10, focusY: 90, zoom: 2 });
    press('Reset');
    press('Done');
    expect(framed).toEqual([CENTRED]);
  });

  it('changes nothing when it is cancelled, and knows what would be lost', () => {
    open();
    expect(fixture.componentInstance.hasChanges()).toBe(false);
    slide('x', 10);
    expect(fixture.componentInstance.hasChanges()).toBe(true);
    press('Cancel');
    expect(fixture.componentInstance.hasChanges()).toBe(false);
    expect(framed).toEqual([]);
  });
});
