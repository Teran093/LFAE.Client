import { CENTRED, coveredSize, eventListRatio, moveFraming, zoomFraming } from './photo-framing';

describe('photo framing', () => {
  it('knows how much of the photo its box hides', () => {
    // A 3:2 photo in a 3:1 box is twice as tall as the box; in a square one, half as wide again
    expect(coveredSize(1.5, 3, 1)).toEqual({ width: 1, height: 2 });
    expect(coveredSize(1.5, 1, 1)).toEqual({ width: 1.5, height: 1 });
    expect(coveredSize(1.5, 3, 2)).toEqual({ width: 2, height: 4 });
  });

  it('follows the finger: to the right shows more of the left', () => {
    // Half a box is hidden at the sides, so moving a quarter of the box is half of the way
    const size = { width: 1.5, height: 1 };
    expect(moveFraming(CENTRED, 0.125, 0, size).focusX).toBe(25);
    expect(moveFraming(CENTRED, -0.125, 0, size).focusX).toBe(75);
  });

  it('stops at the edges of the photo', () => {
    const size = { width: 1.5, height: 2 };
    expect(moveFraming(CENTRED, 9, -9, size)).toEqual({ focusX: 0, focusY: 100, zoom: 1 });
  });

  it('does not move a side that hides nothing', () => {
    expect(moveFraming(CENTRED, 0.3, 0.3, { width: 1, height: 1 })).toEqual(CENTRED);
  });

  it('keeps two decimals, the most the API takes', () => {
    expect(moveFraming(CENTRED, 0.1, 0, { width: 1.7, height: 1 }).focusX).toBe(35.71);
    expect(zoomFraming(CENTRED, 1.23456).zoom).toBe(1.23);
  });

  it('gives each cover of the list of events its own shape, so a poster is seen whole', () => {
    expect(eventListRatio(4 / 5)).toBe(4 / 5);
    expect(eventListRatio(16 / 9)).toBe(16 / 9);
    // Extreme shapes would fill the screen, or be a thin strip
    expect(eventListRatio(0.3)).toBe(9 / 16);
    expect(eventListRatio(5)).toBe(2);
  });

  it('zooms between the whole box and twice as close', () => {
    expect(zoomFraming(CENTRED, 0.4).zoom).toBe(1);
    expect(zoomFraming(CENTRED, 7).zoom).toBe(2);
  });
});
