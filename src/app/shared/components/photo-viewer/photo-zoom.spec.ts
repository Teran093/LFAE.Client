import { FIT, nextScale, panBy, zoomAt } from './photo-zoom';

/** A 1200×800 photo in a 600×600 stage shows as 600×400. */
const BOX = { stage: { width: 600, height: 600 }, photo: { width: 1200, height: 800 } };

describe('photo zoom', () => {
  it('goes through the steps and stops at both ends', () => {
    expect([1, 1.5, 2, 3].map((scale) => nextScale(scale, 1))).toEqual([1.5, 2, 3, 3]);
    expect([3, 2, 1.5, 1].map((scale) => nextScale(scale, -1))).toEqual([2, 1.5, 1, 1]);
  });

  it('goes to the nearest step from a scale set by hand', () => {
    expect(nextScale(1.7, 1)).toBe(2);
    expect(nextScale(1.7, -1)).toBe(1.5);
  });

  it('keeps the point under the pointer in its place', () => {
    // 100 px right of the centre: at double size that point would be at 200, so it moves back 100
    expect(zoomAt(FIT, 2, { x: 100, y: 0 }, BOX)).toEqual({ scale: 2, x: -100, y: 0 });
  });

  it('never zooms out past the whole photo, nor in past the last step', () => {
    expect(zoomAt({ scale: 2, x: 80, y: 0 }, 0.4, { x: 0, y: 0 }, BOX)).toEqual(FIT);
    expect(zoomAt(FIT, 9, { x: 0, y: 0 }, BOX).scale).toBe(3);
  });

  it('stops moving at the edges of the photo', () => {
    // At double size it is 1200×800: 300 px hidden on each side, 100 above and below
    expect(panBy({ scale: 2, x: 0, y: 0 }, 999, -999, BOX)).toEqual({ scale: 2, x: 300, y: -100 });
  });

  it('does not move a photo that fits', () => {
    expect(panBy(FIT, 50, 50, BOX)).toEqual(FIT);
  });
});
