import { DOCUMENT, inject, Service } from '@angular/core';

/** Why a photo can't be used. */
export type PhotoProblem = 'unreadable' | 'unsupported-browser' | 'too-large';

/** What the converter throws; whoever calls it chooses the words. */
export class PhotoError extends Error {
  constructor(public readonly problem: PhotoProblem) {
    super(problem);
  }
}

/** The API refuses bigger files (IMAGE_TOO_LARGE). */
const MAX_BYTES = 2 * 1024 * 1024;
/** From 0 to 1. The first already looks the same as the original; the others are for heavy photos. */
const QUALITIES = [0.82, 0.7, 0.55];

/** Gets a photo ready for the website, in the browser: smaller, as WebP and without private data. */
@Service()
export class PhotoConverterService {
  private readonly document = inject(DOCUMENT);

  /**
   * A WebP copy, at most `maxWidth` pixels wide. The canvas only holds the pixels, so everything
   * else the file carried is left behind: the camera, the date and the place (GPS).
   */
  public async toWebp(file: Blob, maxWidth: number): Promise<Blob> {
    const canvas = await this.draw(file, maxWidth);
    for (const quality of QUALITIES) {
      const photo = await this.encode(canvas, quality);
      if (photo.size <= MAX_BYTES) {
        return photo;
      }
    }
    throw new PhotoError('too-large');
  }

  /** Opens the file and draws it, already at its final size. */
  private async draw(file: Blob, maxWidth: number): Promise<HTMLCanvasElement> {
    let original: ImageBitmap;
    try {
      // from-image: phones save the photo lying down, with a note that says how to turn it
      original = await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      throw new PhotoError('unreadable');
    }
    const scale = Math.min(1, maxWidth / original.width);
    const canvas = this.document.createElement('canvas');
    canvas.width = Math.round(original.width * scale);
    canvas.height = Math.round(original.height * scale);
    const pencil = canvas.getContext('2d')!;
    pencil.imageSmoothingQuality = 'high';
    pencil.drawImage(original, 0, 0, canvas.width, canvas.height);
    // A phone's photo takes tens of MB once open: don't wait for the browser to free them
    original.close();
    return canvas;
  }

  /** Turns the drawing into a file. */
  private async encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
    const photo = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', quality),
    );
    // A browser that can't write WebP doesn't fail: it gives a PNG instead
    if (photo?.type !== 'image/webp') {
      throw new PhotoError('unsupported-browser');
    }
    return photo;
  }
}
