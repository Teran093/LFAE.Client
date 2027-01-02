import { ImageFraming } from '../../core/models/church';
import { Size } from '../components/photo-viewer/photo-zoom';

/** The middle of the photo, as every cover was shown before it could be framed. */
export const CENTRED: ImageFraming = { focusX: 50, focusY: 50, zoom: 1 };

/** The API's limit: covers are at most 1920 px wide, so closer would look blurred. */
export const MAX_FRAMING_ZOOM = 2;

/**
 * The shapes (width / height) a cover is shown in: the header of its page, its photo in the list of
 * churches, and the event cards of the home (`app-event-card`). The list of
 * events and the posters have their own: see eventListRatio().
 */
export const COVER_RATIOS = { computer: 8 / 3, phone: 4 / 5, list: 3 / 2 };

/**
 * The shape of a cover in the list of events, and of a poster in its page: its own, as many are posters whose text would be cut.
 * Only extreme ones are cropped, to a phone's screen (9:16) or a wide banner (2:1).
 */
export function eventListRatio(photoRatio: number): number {
  return Math.min(2, Math.max(9 / 16, photoRatio));
}

/**
 * Whether an event's cover is square or tall, like most posters. Its page shows it whole beside the
 * text, and the list gives it a narrower column, or it would be taller than the screen.
 */
export function isPoster(photoRatio: number): boolean {
  return photoRatio < 1.2;
}

/** The photo's size in a box it covers, where 1 is the box's own side: 1.5 hides a third of it. */
export function coveredSize(photoRatio: number, boxRatio: number, zoom: number): Size {
  return {
    width: Math.max(1, photoRatio / boxRatio) * zoom,
    height: Math.max(1, boxRatio / photoRatio) * zoom,
  };
}

/**
 * Moves the photo in its box by (x, y), in parts of the box: 0.5 is half of it. `size` comes from
 * coveredSize(). A side that hides nothing can't move.
 */
export function moveFraming(framing: ImageFraming, x: number, y: number, size: Size): ImageFraming {
  return {
    ...framing,
    focusX: movedFocus(framing.focusX, x, size.width),
    focusY: movedFocus(framing.focusY, y, size.height),
  };
}

export function zoomFraming(framing: ImageFraming, zoom: number): ImageFraming {
  return { ...framing, zoom: round(Math.min(MAX_FRAMING_ZOOM, Math.max(1, zoom))) };
}

export function hasSameFraming(a: ImageFraming, b: ImageFraming): boolean {
  return a.focusX === b.focusX && a.focusY === b.focusY && a.zoom === b.zoom;
}

/** With focus 0 the photo's start touches the box's start; with 100 the ends touch. */
function movedFocus(focus: number, move: number, size: number): number {
  const hidden = size - 1;
  if (hidden < 0.001) {
    return focus;
  }
  // Dragging the photo to the right shows more of its left
  return round(Math.min(100, Math.max(0, focus - (move / hidden) * 100)));
}

/** The API takes two decimals at most. `+ 0` turns -0 into 0. */
function round(value: number): number {
  return Math.round(value * 100) / 100 + 0;
}
