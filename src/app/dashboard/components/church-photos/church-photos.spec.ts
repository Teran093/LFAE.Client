import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import {
  ChurchPhotoSet,
  DashboardChurch,
  DashboardImage,
} from '../../../core/models/dashboard-church';
import { Language } from '../../../core/models/language';
import { ChurchImageService } from '../../../core/services/church-image.service';
import { PhotoConverterService, PhotoError } from '../../../core/services/photo-converter.service';
import { ChurchPhotos } from './church-photos';

const LANGUAGES: Language[] = [
  { code: 'es', name: 'Spanish', active: true, isDefault: false },
  { code: 'en', name: 'English', active: true, isDefault: true },
];

function photo(id: string, altText: string, caption: string | null = null): DashboardImage {
  const translations = [{ languageCode: 'en', altText, caption }];
  return { id, url: `https://images.example/${id}.webp`, width: 1200, height: 900, translations };
}

const COVER = photo('c', 'The front door');
const GALLERY = [photo('1', 'Singing', 'Sunday'), photo('2', 'Praying'), photo('3', 'Eating')];
const CHURCH: DashboardChurch = {
  id: '9',
  type: 'church',
  slug: 'lisbon',
  countryCode: 'PT',
  city: 'Lisboa',
  address: null,
  latitude: null,
  longitude: null,
  translations: [],
  meetings: [],
  contact: null,
  cover: COVER,
  gallery: GALLERY,
  createdAt: '2026-12-20T10:00:00Z',
  updatedAt: '2026-12-20T10:00:00Z',
  version: 3,
};
const WEBP = new Blob(['webp'], { type: 'image/webp' });

describe('ChurchPhotos', () => {
  let fixture: ComponentFixture<ChurchPhotos>;
  let host: HTMLElement;
  let images: Record<'upload' | 'update' | 'reorderGallery' | 'delete', ReturnType<typeof vi.fn>>;
  let toWebp: ReturnType<typeof vi.fn>;
  let outdated: number;

  beforeAll(() => {
    // jsdom may lack them: just toggle the open attribute
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
    URL.createObjectURL ??= () => 'blob:preview';
    URL.revokeObjectURL ??= () => undefined;
  });

  /** `photos`: null for a church that isn't added yet. */
  async function setUp(photos: Partial<ChurchPhotoSet> | null = {}): Promise<void> {
    images = { upload: vi.fn(), update: vi.fn(), reorderGallery: vi.fn(), delete: vi.fn() };
    toWebp = vi.fn().mockResolvedValue(WEBP);
    outdated = 0;
    TestBed.configureTestingModule({
      providers: [
        { provide: ChurchImageService, useValue: images },
        { provide: PhotoConverterService, useValue: { toWebp } },
      ],
    });
    fixture = TestBed.createComponent(ChurchPhotos);
    fixture.componentRef.setInput('church', photos && { ...CHURCH, ...photos });
    fixture.componentRef.setInput('languages', LANGUAGES);
    fixture.componentInstance.outdated.subscribe(() => outdated++);
    host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    await fixture.whenStable();
  }

  function button(name: string): HTMLButtonElement | undefined {
    return [...host.querySelectorAll('button')].find(
      (b) => b.textContent!.replace(/\s+/g, ' ').trim() === name,
    );
  }

  async function press(name: string): Promise<void> {
    button(name)!.click();
    await fixture.whenStable();
  }

  /** The gallery's descriptions, in the order they are shown. */
  function gallery(): string[] {
    return [...host.querySelectorAll('[data-photo] [data-alt]')].map((p) => p.textContent!.trim());
  }

  function form(): HTMLDialogElement {
    return host.querySelector('app-photo-form-dialog dialog')!;
  }

  async function choose(file = new File(['jpg'], 'IMG_1.jpg', { type: 'image/jpeg' })) {
    const input = form().querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  async function fill(id: string, value: string): Promise<void> {
    const field = form().querySelector<HTMLTextAreaElement>(`#photo-${id}`)!;
    field.value = value;
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function submit(): Promise<void> {
    form()
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  it('shows the cover and the gallery with their descriptions', async () => {
    await setUp();
    expect(host.querySelector('[data-cover]')!.textContent).toContain('The front door');
    expect(gallery()).toEqual(['Singing', 'Praying', 'Eating']);
    expect(host.textContent).toContain('Sunday');
  });

  function alertText(): string {
    return [...form().querySelectorAll('[role=alert]')].map((a) => a.textContent).join(' ');
  }

  /** Adds a photo with its description, through the dialog. */
  async function add(description: string, opener = 'Add a photo'): Promise<void> {
    await press(opener);
    await choose();
    await fill('alt-en', description);
    await submit();
  }

  async function save(): Promise<string | null> {
    const problem = await fixture.componentInstance.save('9');
    await fixture.whenStable();
    return problem;
  }

  function expectNothingSent(): void {
    for (const send of Object.values(images)) {
      expect(send).not.toHaveBeenCalled();
    }
  }

  function removedText(): string {
    return host.querySelector('[data-removed]')!.textContent!.replace(/\s+/g, ' ').trim();
  }

  describe('adding', () => {
    it('shows the photo at once, and uploads it when the church is saved', async () => {
      await setUp();
      await press('Add a photo');
      expect(document.activeElement).toBe(button('Choose a photo'));
      await choose();
      expect(toWebp).toHaveBeenCalledWith(expect.any(File), 1200);
      expect(form().querySelector('img')!.src).toContain('blob:');
      await fill('alt-en', ' Dancing ');
      await fill('caption-es', 'Fiesta');
      await submit();

      expect(form().open).toBe(false);
      expect(gallery()).toEqual(['Singing', 'Praying', 'Eating', 'Dancing']);
      const rows = host.querySelectorAll('[data-photo]');
      expect(rows[3].textContent).toContain('Not saved yet');
      expect(rows[0].textContent).not.toContain('Not saved yet');
      expect(rows[3].querySelector('img')!.src).toContain('blob:');
      expect(fixture.componentInstance.hasChanges()).toBe(true);
      expectNothingSent();

      images.upload.mockReturnValue(of(photo('4', 'Dancing')));
      expect(await save()).toBeNull();
      expect(images.upload).toHaveBeenCalledExactlyOnceWith(
        '9',
        'gallery',
        WEBP,
        [
          { languageCode: 'en', altText: 'Dancing', caption: null },
          { languageCode: 'es', altText: null, caption: 'Fiesta' },
        ],
        undefined,
      );
      expect(images.reorderGallery).not.toHaveBeenCalled();
      expect(fixture.componentInstance.hasChanges()).toBe(false);
      expect(host.textContent).not.toContain('Not saved yet');
    });

    it('replaces the cover: wider, and without a caption', async () => {
      await setUp();
      await press('Replace cover');
      await choose();
      expect(toWebp).toHaveBeenCalledWith(expect.any(File), 1920);
      expect(form().querySelector('#photo-caption-en')).toBeNull();
      await fill('alt-en', 'The new door');
      await submit();
      const cover = host.querySelector('[data-cover]')!;
      expect(cover.textContent).toContain('The new door');
      expect(cover.textContent).toContain('Not saved yet');

      images.upload.mockReturnValue(of(photo('n', 'The new door')));
      await save();
      expect(images.upload.mock.calls[0][1]).toBe('cover');
      // The API replaces the old cover by itself
      expect(images.delete).not.toHaveBeenCalled();
    });

    it('works on a church that is not added yet', async () => {
      await setUp(null);
      expect(fixture.componentInstance.hasChanges()).toBe(false);
      await add('Dancing');
      images.upload.mockReturnValue(of(photo('4', 'Dancing')));
      await save();
      expect(images.upload.mock.calls[0][0]).toBe('9');
    });

    it('asks for the photo and its description', async () => {
      await setUp({ cover: null });
      await press('Add a cover');
      await submit();
      expect(alertText()).toContain('Choose a photo.');
      expect(form().querySelector('#photo-alt-en-error')!.textContent).toContain('in English');
      expect(form().open).toBe(true);
    });

    it.each([
      ['unreadable', 'JPG or PNG'],
      ['unsupported-browser', 'Chrome'],
      ['too-large', 'too heavy'],
    ] as const)('explains a photo that is %s', async (problem, message) => {
      await setUp();
      toWebp.mockRejectedValue(new PhotoError(problem));
      await press('Add a photo');
      await choose();
      expect(alertText()).toContain(message);
    });

    it('offers no more photos once the gallery is full, also with unsaved ones', async () => {
      await setUp({ gallery: Array.from({ length: 19 }, (_, i) => photo(`${i}`, `Photo ${i}`)) });
      await add('Dancing');
      expect(button('Add a photo')).toBeUndefined();
      expect(host.textContent).toContain('20 photos');
    });

    it('has unsaved changes while the dialog holds something new', async () => {
      await setUp();
      await press('Add a photo');
      expect(fixture.componentInstance.hasChanges()).toBe(false);
      await fill('alt-en', 'Dancing');
      expect(fixture.componentInstance.hasChanges()).toBe(true);
      await press('Cancel');
      expect(fixture.componentInstance.hasChanges()).toBe(false);
    });
  });

  it("edits a photo's texts, without asking for the photo again", async () => {
    await setUp();
    await press('Edit the texts of photo 1');
    expect(form().querySelector<HTMLTextAreaElement>('#photo-alt-en')!.value).toBe('Singing');
    expect(document.activeElement).toBe(form().querySelector('#photo-alt-en'));
    expect(form().querySelector('input[type=file]')).toBeNull();
    await fill('alt-en', 'Singing together');
    await submit();
    expect(gallery()[0]).toBe('Singing together');
    expect(host.querySelector('[data-photo]')!.textContent).toContain('Not saved yet');
    expectNothingSent();

    images.update.mockReturnValue(of(photo('1', 'Singing together', 'Sunday')));
    await save();
    expect(images.update).toHaveBeenCalledExactlyOnceWith(
      '9',
      '1',
      [{ languageCode: 'en', altText: 'Singing together', caption: 'Sunday' }],
      undefined,
    );
    expect(fixture.componentInstance.hasChanges()).toBe(false);
  });

  describe('framing the cover', () => {
    function framing(): HTMLDialogElement {
      return host.querySelector('app-photo-framing-dialog dialog[open]')!;
    }

    async function moveTo(focusX: number): Promise<void> {
      const slider = framing().querySelector<HTMLInputElement>('[id$=-x]')!;
      slider.value = `${focusX}`;
      slider.dispatchEvent(new Event('input'));
      await fixture.whenStable();
      [...framing().querySelectorAll('button')]
        .find((b) => b.textContent!.trim() === 'Done')!
        .click();
      await fixture.whenStable();
    }

    it('adjusts it without uploading it again', async () => {
      await setUp();
      await press('Adjust photo');
      await moveTo(20);
      const cover = host.querySelector('[data-cover]')!;
      expect(cover.querySelector('img')!.style.getPropertyValue('object-position')).toBe('20% 50%');
      expect(cover.textContent).toContain('Not saved yet');
      expectNothingSent();

      images.update.mockReturnValue(of(COVER));
      await save();
      const texts = COVER.translations;
      const expected = { focusX: 20, focusY: 50, zoom: 1 };
      expect(images.update).toHaveBeenCalledExactlyOnceWith('9', 'c', texts, expected);
      expect(images.upload).not.toHaveBeenCalled();
      expect(fixture.componentInstance.hasChanges()).toBe(false);
    });

    it('asks for it as soon as a new cover is chosen', async () => {
      await setUp();
      await press('Replace cover');
      await choose();
      await moveTo(70);
      expect(form().open).toBe(true);
      await fill('alt-en', 'The new door');
      await submit();
      images.upload.mockReturnValue(of(photo('n', 'The new door')));
      await save();
      expect(images.upload.mock.calls[0][4]).toEqual({ focusX: 70, focusY: 50, zoom: 1 });
    });

    it('does not ask for it for a gallery photo', async () => {
      await setUp();
      await press('Add a photo');
      await choose();
      expect(framing()).toBeNull();
    });
  });

  it('uploads a new photo with its last texts', async () => {
    await setUp();
    await add('Dancing');
    await press('Edit the texts of photo 4');
    await fill('alt-en', 'Dancing outside');
    await submit();
    images.upload.mockReturnValue(of(photo('4', 'Dancing outside')));
    await save();
    expect(images.upload.mock.calls[0][3][0].altText).toBe('Dancing outside');
    expect(images.update).not.toHaveBeenCalled();
  });

  describe('deleting', () => {
    it('takes it out of the page, and deletes it when the church is saved', async () => {
      await setUp();
      await press('Delete photo 2');
      expect(gallery()).toEqual(['Singing', 'Eating']);
      expect(document.activeElement).toBe(host.querySelector('#church-photos-title'));
      expect(removedText()).toContain('“Praying” will be deleted when you save.');
      expectNothingSent();

      images.delete.mockReturnValue(of(undefined));
      expect(await save()).toBeNull();
      expect(images.delete).toHaveBeenCalledExactlyOnceWith('9', '2');
      expect(images.reorderGallery).not.toHaveBeenCalled();
      expect(host.querySelector('[data-removed]')).toBeNull();
    });

    it('can be undone, one photo after the other, each back in its place', async () => {
      await setUp();
      await press('Delete photo 2');
      await press('Delete photo 1');
      await press('Undo');
      expect(gallery()).toEqual(['Singing', 'Eating']);
      await press('Undo');
      expect(gallery()).toEqual(['Singing', 'Praying', 'Eating']);
      expect(host.querySelector('[data-removed]')).toBeNull();
      expect(fixture.componentInstance.hasChanges()).toBe(false);
      expect(document.activeElement).toBe(host.querySelector('#church-photos-title'));
    });

    it('deletes the cover, and can undo it', async () => {
      await setUp();
      await press('Delete cover');
      expect(button('Add a cover')).toBeDefined();
      await press('Undo');
      expect(host.querySelector('[data-cover]')!.textContent).toContain('The front door');

      await press('Delete cover');
      images.delete.mockReturnValue(of(undefined));
      await save();
      expect(images.delete).toHaveBeenCalledExactlyOnceWith('9', 'c');
    });

    it('cannot undo the cover once there is another one', async () => {
      await setUp();
      await press('Delete cover');
      await add('The new door', 'Add a cover');
      expect(host.querySelector('[data-removed]')).toBeNull();
    });

    it('sends nothing for a photo that was never saved', async () => {
      await setUp();
      await add('Dancing');
      await press('Delete photo 4');
      expect(removedText()).toContain('“Dancing” was removed.');
      expect(fixture.componentInstance.hasChanges()).toBe(false);
      expect(await save()).toBeNull();
      expectNothingSent();
    });

    it('is fine when someone had already deleted it', async () => {
      await setUp();
      images.delete.mockReturnValue(throwError(() => new AppError('Gone', 'RESOURCE_NOT_FOUND')));
      await press('Delete photo 2');
      expect(await save()).toBeNull();
      expect(fixture.componentInstance.hasChanges()).toBe(false);
    });
  });

  describe('reordering', () => {
    it('moves a photo with its buttons, keeps the focus and says the new place', async () => {
      await setUp();
      button('Move photo 2 up')!.focus();
      await press('Move photo 2 up');
      expect(gallery()).toEqual(['Praying', 'Singing', 'Eating']);
      expect(document.activeElement).toBe(button('Move photo 1 up'));
      expect(host.querySelector('[data-order-status]')!.textContent).toContain('1 of 3');
      expectNothingSent();
    });

    it('does nothing at the ends', async () => {
      await setUp();
      expect(button('Move photo 1 up')!.getAttribute('aria-disabled')).toBe('true');
      await press('Move photo 1 up');
      await press('Move photo 3 down');
      expect(fixture.componentInstance.hasChanges()).toBe(false);
    });

    it('sends only the last order, when the church is saved', async () => {
      await setUp();
      images.reorderGallery.mockReturnValue(of([]));
      await press('Move photo 3 up');
      await press('Move photo 2 up');
      await save();
      expect(images.reorderGallery).toHaveBeenCalledExactlyOnceWith('9', ['3', '1', '2']);
      expect(fixture.componentInstance.hasChanges()).toBe(false);
    });

    it('has no changes once everything is back in its place', async () => {
      await setUp();
      await press('Move photo 1 down');
      expect(fixture.componentInstance.hasChanges()).toBe(true);
      await press('Move photo 1 down');
      expect(fixture.componentInstance.hasChanges()).toBe(false);
    });
  });

  describe('saving', () => {
    it('deletes first, so there is room, and orders at the end, with the new ids', async () => {
      await setUp();
      const calls: string[] = [];
      images.delete.mockImplementation(() => (calls.push('delete'), of(undefined)));
      images.upload.mockImplementation(() => (calls.push('upload'), of(photo('4', 'Dancing'))));
      images.reorderGallery.mockImplementation(() => (calls.push('order'), of([])));
      await add('Dancing');
      await press('Move photo 4 up');
      await press('Delete photo 1');
      await save();
      expect(calls).toEqual(['delete', 'upload', 'order']);
      expect(images.reorderGallery).toHaveBeenCalledWith('9', ['2', '4', '3']);
    });

    it('says how many photos are uploaded', async () => {
      await setUp();
      await add('Dancing');
      await add('Playing');
      const first = new Subject<DashboardImage>();
      images.upload.mockReturnValueOnce(first).mockReturnValue(of(photo('5', 'Playing')));
      const saving = fixture.componentInstance.save('9');
      expect(fixture.componentInstance.progress()).toBe('Uploading photo 1 of 2…');
      first.next(photo('4', 'Dancing'));
      first.complete();
      await saving;
      expect(fixture.componentInstance.progress()).toBeNull();
    });

    it('stops at a photo that fails, and next time sends only what is missing', async () => {
      await setUp();
      await add('Dancing');
      await add('Playing');
      const failure = new AppError('Offline', 'NETWORK_ERROR');
      images.upload
        .mockReturnValueOnce(of(photo('4', 'Dancing')))
        .mockReturnValueOnce(throwError(() => failure))
        .mockReturnValueOnce(of(photo('5', 'Playing')));

      expect(await save()).toContain('“Playing”');
      expect(failure.isHandled).toBe(true);
      const rows = [...host.querySelectorAll('[data-photo]')];
      expect(rows.map((row) => row.textContent!.includes('Not saved yet'))).toEqual([
        false,
        false,
        false,
        false,
        true,
      ]);
      expect(document.activeElement).toBe(host.querySelector('#church-photos-title'));

      expect(await save()).toBeNull();
      expect(images.upload).toHaveBeenCalledTimes(3);
      expect(images.upload.mock.calls[2][3][0].altText).toBe('Playing');
      expect(images.reorderGallery).not.toHaveBeenCalled();
    });

    it('explains that photos cannot be stored right now', async () => {
      await setUp();
      await add('Dancing');
      const failure = new AppError('No storage', 'IMAGE_STORAGE_UNAVAILABLE');
      images.upload.mockReturnValue(throwError(() => failure));
      expect(await save()).toContain("can't be saved right now");
      expect(outdated).toBe(0);
    });

    it("asks for the photos again when someone else changed them, keeping one's own", async () => {
      await setUp();
      await press('Move photo 1 down');
      images.reorderGallery.mockReturnValue(throwError(() => new AppError('x', 'GALLERY_CHANGED')));
      expect(await save()).toContain('Someone else');
      expect(outdated).toBe(1);

      const theirs = [...GALLERY, photo('7', 'Theirs')];
      fixture.componentRef.setInput('church', { ...CHURCH, gallery: theirs });
      await fixture.whenStable();
      expect(gallery()).toEqual(['Praying', 'Singing', 'Eating', 'Theirs']);
    });

    it('stops when the person leaves the page', async () => {
      await setUp();
      await add('Dancing');
      await add('Playing');
      const first = new Subject<DashboardImage>();
      images.upload.mockReturnValue(first);
      const saving = fixture.componentInstance.save('9');
      fixture.destroy();
      first.next(photo('4', 'Dancing'));
      first.complete();
      await saving;
      expect(images.upload).toHaveBeenCalledTimes(1);
    });
  });
});
