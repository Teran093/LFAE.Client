import { TestBed } from '@angular/core/testing';
import { PhotoConverterService, PhotoError } from './photo-converter.service';

const FILE = new Blob(['photo'], { type: 'image/jpeg' });
const MB = 1024 * 1024;

/** A blob that says it weighs `size`, without filling the memory. */
function blobOf(type: string, size = 1000): Blob {
  const blob = new Blob(['x'], { type });
  Object.defineProperty(blob, 'size', { value: size });
  return blob;
}

/** jsdom can't decode or draw photos: these stand in for the browser's canvas. */
describe('PhotoConverterService', () => {
  let drawn: { width: number; height: number }[];
  let qualities: (number | undefined)[];
  let answers: (Blob | null)[];
  let close: ReturnType<typeof vi.fn>;

  function photoOf(width: number, height: number): void {
    close = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width, height, close }));
  }

  beforeEach(() => {
    drawn = [];
    qualities = [];
    answers = [];
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: (_: unknown, _x: number, _y: number, width: number, height: number) =>
        drawn.push({ width, height }),
    } as unknown as RenderingContext);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done, _type, quality) => {
      qualities.push(quality);
      done(answers.length > 1 ? answers.shift()! : answers[0]);
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function convert(maxWidth = 1200): Promise<Blob> {
    return TestBed.inject(PhotoConverterService).toWebp(FILE, maxWidth);
  }

  async function problemOf(conversion: Promise<Blob>): Promise<string> {
    const error: unknown = await conversion.catch((e: unknown) => e);
    return error instanceof PhotoError ? error.problem : 'none';
  }

  it('makes a wide photo smaller, keeping its shape, and frees the original', async () => {
    photoOf(4000, 3000);
    answers = [blobOf('image/webp')];
    expect((await convert()).type).toBe('image/webp');
    expect(drawn).toEqual([{ width: 1200, height: 900 }]);
    expect(close).toHaveBeenCalled();
  });

  it('never makes a small photo bigger', async () => {
    photoOf(800, 601);
    answers = [blobOf('image/webp')];
    await convert();
    expect(drawn).toEqual([{ width: 800, height: 601 }]);
  });

  it('lowers the quality until the photo fits in 2 MB', async () => {
    photoOf(1200, 900);
    answers = [blobOf('image/webp', 3 * MB), blobOf('image/webp', 2 * MB)];
    expect((await convert()).size).toBe(2 * MB);
    expect(qualities).toHaveLength(2);
    expect(qualities[1]).toBeLessThan(qualities[0]!);
  });

  it('gives up on a photo that never fits', async () => {
    photoOf(1200, 9000);
    answers = [blobOf('image/webp', 3 * MB)];
    expect(await problemOf(convert())).toBe('too-large');
  });

  it("says when the file isn't a photo the browser can open", async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('no')));
    expect(await problemOf(convert())).toBe('unreadable');
  });

  it('says when the browser answers with a PNG because it cannot write WebP', async () => {
    photoOf(1200, 900);
    answers = [blobOf('image/png')];
    expect(await problemOf(convert())).toBe('unsupported-browser');
  });
});
