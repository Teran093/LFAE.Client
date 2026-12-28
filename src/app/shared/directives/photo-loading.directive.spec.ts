import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PhotoLoading } from './photo-loading.directive';

@Component({
  imports: [PhotoLoading],
  template: `
    <img appPhotoLoading #photo="photoLoading" alt="" [src]="src" />
    @if (photo.loading()) {
      <p>Loading</p>
    }
  `,
})
class Host {
  protected readonly src = 'photo.webp';
}

describe('PhotoLoading', () => {
  let fixture: ComponentFixture<Host>;

  /** `complete` is what the browser says of a photo it already has. jsdom never loads one. */
  async function setUp(complete: boolean): Promise<void> {
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(complete);
    fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
  }

  function isLoading(): boolean {
    return fixture.nativeElement.querySelector('p') !== null;
  }

  afterEach(() => vi.restoreAllMocks());

  it.each(['load', 'error'])('is loading until the photo ends with "%s"', async (event) => {
    await setUp(false);
    expect(isLoading()).toBe(true);

    fixture.nativeElement.querySelector('img').dispatchEvent(new Event(event));
    await fixture.whenStable();
    expect(isLoading()).toBe(false);
  });

  it('is not loading when the browser had the photo before Angular started', async () => {
    await setUp(true);
    expect(isLoading()).toBe(false);
  });
});
