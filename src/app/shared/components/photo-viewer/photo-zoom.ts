/** How a photo is shown: its size (1 is the whole photo) and how far its centre has moved, in px. */
export interface PhotoView {
  scale: number;
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

/** The area the photo is shown in, and the photo's own size. */
export interface PhotoBox {
  stage: Size;
  photo: Size;
}

/** The whole photo, centred. */
export const FIT: PhotoView = { scale: 1, x: 0, y: 0 };

/** More than 3 only shows a blurry photo: they are at most 1920 px wide. */
const STEPS = [1, 1.5, 2, 3];
export const MAX_SCALE = STEPS[STEPS.length - 1];

/** The next size of the zoom buttons: bigger (1) or smaller (-1). */
export function nextScale(scale: number, direction: 1 | -1): number {
  return direction === 1
    ? (STEPS.find((step) => step > scale) ?? MAX_SCALE)
    : (STEPS.filter((step) => step < scale).at(-1) ?? 1);
}

/** Zooms to `scale` keeping `point` (from the centre of the stage) where it is. */
export function zoomAt(
  view: PhotoView,
  scale: number,
  point: { x: number; y: number },
  box: PhotoBox,
): PhotoView {
  const to = Math.min(MAX_SCALE, Math.max(1, scale));
  const ratio = to / view.scale;
  return inside(
    {
      scale: to,
      x: point.x - (point.x - view.x) * ratio,
      y: point.y - (point.y - view.y) * ratio,
    },
    box,
  );
}

export function panBy(view: PhotoView, x: number, y: number, box: PhotoBox): PhotoView {
  return inside({ scale: view.scale, x: view.x + x, y: view.y + y }, box);
}

/** Stops the photo at its edges, so it can't be lost from sight. */
function inside({ scale, x, y }: PhotoView, { stage, photo }: PhotoBox): PhotoView {
  // The size of the whole photo in the stage, as `object-fit: contain` draws it
  const fit = Math.min(stage.width / photo.width, stage.height / photo.height);
  const limit = (value: number, photoSide: number, stageSide: number): number => {
    const hidden = Math.max(0, (photoSide * fit * scale - stageSide) / 2);
    // `+ 0` turns -0 into 0
    return Math.min(hidden, Math.max(-hidden, value)) + 0;
  };
  return {
    scale,
    x: limit(x, photo.width, stage.width),
    y: limit(y, photo.height, stage.height),
  };
}
