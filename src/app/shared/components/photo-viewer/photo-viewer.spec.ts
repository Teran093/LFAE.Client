import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PhotoViewer } from './photo-viewer';

function photo(name: string, caption: string | null = null) {
  const url = `https://images.example.org/${name}.webp`;
  return { url, width: 1200, height: 800, alt: `Alt of ${name}`, caption };
}

describe('PhotoViewer', () => {
  let fixture: ComponentFixture<PhotoViewer>;
  let viewer: HTMLElement;

  beforeAll(() => {
    // jsdom has no modal dialogs
    HTMLDialogElement.prototype.showModal = function (): void {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function (): void {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
  });

  function setUp(photos = [photo('one'), photo('two', 'Sunday lunch'), photo('three')]): void {
    fixture = TestBed.createComponent(PhotoViewer);
    fixture.componentRef.setInput('photos', photos);
    viewer = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    fixture.componentInstance.open(0);
    fixture.detectChanges();
  }

  function button(label: string): HTMLButtonElement {
    return viewer.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  }

  function click(label: string): void {
    button(label).click();
    fixture.detectChanges();
  }

  function press(key: string, options: KeyboardEventInit = {}): void {
    viewer
      .querySelector('dialog')!
      .dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...options }));
    fixture.detectChanges();
  }

  function shown(): string {
    return viewer.querySelector('img')!.alt;
  }

  function text(): string {
    return viewer.textContent!.replace(/\s+/g, ' ');
  }

  it('shows one photo with its position and caption', () => {
    setUp();
    expect(shown()).toBe('Alt of one');
    click('Next photo');
    expect(shown()).toBe('Alt of two');
    expect(text()).toContain('Photo 2 of 3');
    expect(text()).toContain('Sunday lunch');
  });

  it('goes round from the first photo to the last', () => {
    setUp();
    click('Previous photo');
    expect(shown()).toBe('Alt of three');
    press('ArrowRight');
    expect(shown()).toBe('Alt of one');
  });

  it('has no previous nor next with a single photo', () => {
    setUp([photo('one')]);
    expect(button('Next photo')).toBeNull();
    press('ArrowRight');
    expect(shown()).toBe('Alt of one');
  });

  it('zooms with its buttons and keys, and says when it can go no further', () => {
    setUp();
    expect(button('Zoom out').getAttribute('aria-disabled')).toBe('true');
    click('Zoom in');
    expect(text()).toContain('150%');
    press('+');
    press('+');
    press('+');
    expect(text()).toContain('300%');
    expect(button('Zoom in').getAttribute('aria-disabled')).toBe('true');
    press('0');
    expect(text()).toContain('100%');
  });

  it("leaves the browser's own zoom alone", () => {
    setUp();
    press('+', { ctrlKey: true });
    expect(text()).toContain('100%');
  });

  it('keeps the photo while it is zoomed in: the arrows move over it', () => {
    setUp();
    click('Zoom in');
    press('ArrowRight');
    expect(shown()).toBe('Alt of one');
  });

  it('shows the next photo whole again', () => {
    setUp();
    click('Zoom in');
    click('Next photo');
    expect(text()).toContain('100%');
  });

  it('closes and leaves no photo behind', () => {
    setUp();
    click('Close photos');
    expect(viewer.querySelector('dialog')!.open).toBe(false);
    expect(viewer.querySelector('img')).toBeNull();
  });
});
