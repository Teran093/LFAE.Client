import { TestBed } from '@angular/core/testing';
import { CENTRED } from '../../../shared/utils/photo-framing';
import { CoverSubject } from '../photo-framing-dialog/photo-framing-dialog';
import { CoverPreview } from './cover-preview';

describe('CoverPreview', () => {
  function ratioOf(subject: CoverSubject, width: number, height: number): string {
    const fixture = TestBed.createComponent(CoverPreview);
    fixture.componentRef.setInput('subject', subject);
    fixture.componentRef.setInput('url', 'cover.webp');
    fixture.componentRef.setInput('framing', CENTRED);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const image = host.querySelector('img')!;
    Object.defineProperties(image, {
      naturalWidth: { value: width },
      naturalHeight: { value: height },
    });
    image.dispatchEvent(new Event('load'));
    fixture.detectChanges();
    return host.style.getPropertyValue('--ratio');
  }

  it("shows an event's poster whole, and any other cover as the top of its page", () => {
    expect(ratioOf('event', 1080, 1350)).toBe('0.8');
    expect(Number(ratioOf('event', 1500, 1000))).toBeCloseTo(8 / 3);
    expect(Number(ratioOf('church', 1080, 1350))).toBeCloseTo(8 / 3);
  });
});
