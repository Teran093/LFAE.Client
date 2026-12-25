import { signal } from '@angular/core';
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
import { NotificationService } from '../../../core/services/notification.service';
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
};
const WEBP = new Blob(['webp'], { type: 'image/webp' });

describe('ChurchPhotos', () => {
  let fixture: ComponentFixture<ChurchPhotos>;
  let host: HTMLElement;
  let images: Record<
    'upload' | 'updateTexts' | 'reorderGallery' | 'delete',
    ReturnType<typeof vi.fn>
  >;
  let toWebp: ReturnType<typeof vi.fn>;
  let success: ReturnType<typeof vi.fn>;
  let changes: ChurchPhotoSet[];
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

  async function setUp(photos: Partial<ChurchPhotoSet> = {}): Promise<void> {
    images = { upload: vi.fn(), updateTexts: vi.fn(), reorderGallery: vi.fn(), delete: vi.fn() };
    toWebp = vi.fn().mockResolvedValue(WEBP);
    success = vi.fn();
    changes = [];
    outdated = 0;
    TestBed.configureTestingModule({
      providers: [
        { provide: ChurchImageService, useValue: images },
        { provide: PhotoConverterService, useValue: { toWebp } },
        { provide: NotificationService, useValue: { success, toasts: signal([]) } },
      ],
    });
    fixture = TestBed.createComponent(ChurchPhotos);
    fixture.componentRef.setInput('church', { ...CHURCH, ...photos });
    fixture.componentRef.setInput('languages', LANGUAGES);
    // As the page does: the change comes back in the church
    fixture.componentInstance.changed.subscribe((set) => {
      changes.push(set);
      fixture.componentRef.setInput('church', { ...CHURCH, ...set });
    });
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

  function alertText(): string {
    return [...form().querySelectorAll('[role=alert]')].map((a) => a.textContent!.trim()).join(' ');
  }

  it('shows the cover and the gallery with their descriptions', async () => {
    await setUp();
    expect(host.querySelector('[data-cover]')!.textContent).toContain('The front door');
    expect(gallery()).toEqual(['Singing', 'Praying', 'Eating']);
    expect(host.textContent).toContain('Sunday');
  });

  describe('adding', () => {
    it('converts the photo for the gallery and uploads it with its texts', async () => {
      await setUp();
      const added = photo('4', 'Dancing');
      images.upload.mockReturnValue(of(added));
      await press('Add a photo');
      expect(document.activeElement).toBe(button('Choose a photo'));
      await choose();
      expect(toWebp).toHaveBeenCalledWith(expect.any(File), 1200);
      expect(form().querySelector('img')!.src).toContain('blob:');

      await fill('alt-en', ' Dancing ');
      await fill('caption-es', 'Fiesta');
      await submit();
      expect(images.upload).toHaveBeenCalledWith('9', 'gallery', WEBP, [
        { languageCode: 'en', altText: 'Dancing', caption: null },
        { languageCode: 'es', altText: null, caption: 'Fiesta' },
      ]);
      expect(changes).toEqual([{ cover: COVER, gallery: [...GALLERY, added] }]);
      expect(form().open).toBe(false);
      expect(success).toHaveBeenCalledWith('The photo was added.');
    });

    it('replaces the cover: wider, and without a caption', async () => {
      await setUp();
      const cover = photo('n', 'The new door');
      images.upload.mockReturnValue(of(cover));
      await press('Replace cover');
      await choose();
      expect(toWebp).toHaveBeenCalledWith(expect.any(File), 1920);
      expect(form().querySelector('#photo-caption-en')).toBeNull();
      await fill('alt-en', 'The new door');
      await submit();
      expect(images.upload.mock.calls[0][1]).toBe('cover');
      expect(changes).toEqual([{ cover, gallery: GALLERY }]);
    });

    it('asks for the photo and its description', async () => {
      await setUp({ cover: null });
      await press('Add a cover');
      await submit();
      expect(alertText()).toContain('Choose a photo.');
      expect(form().querySelector('#photo-alt-en-error')!.textContent).toContain('in English');
      expect(images.upload).not.toHaveBeenCalled();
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

    it('keeps the photo and the texts when the upload fails', async () => {
      await setUp();
      const failure = new AppError('No storage', 'IMAGE_STORAGE_UNAVAILABLE');
      images.upload.mockReturnValue(throwError(() => failure));
      await press('Add a photo');
      await choose();
      await fill('alt-en', 'Dancing');
      await submit();
      expect(alertText()).toContain("can't be stored yet");
      expect(failure.isHandled).toBe(true);
      expect(form().open).toBe(true);
      expect(form().querySelector('img')).not.toBeNull();
      expect(changes).toEqual([]);
    });

    it('offers no more photos once the gallery is full', async () => {
      await setUp({ gallery: Array.from({ length: 20 }, (_, i) => photo(`${i}`, `Photo ${i}`)) });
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
    const edited = photo('1', 'Singing together');
    images.updateTexts.mockReturnValue(of(edited));
    await press('Edit the texts of photo 1');
    expect(form().querySelector<HTMLTextAreaElement>('#photo-alt-en')!.value).toBe('Singing');
    expect(document.activeElement).toBe(form().querySelector('#photo-alt-en'));
    expect(form().querySelector('input[type=file]')).toBeNull();
    await fill('alt-en', 'Singing together');
    await submit();
    expect(images.updateTexts).toHaveBeenCalledWith('9', '1', [
      { languageCode: 'en', altText: 'Singing together', caption: 'Sunday' },
    ]);
    expect(gallery()[0]).toBe('Singing together');
  });

  describe('deleting', () => {
    function confirmation(): HTMLDialogElement {
      return host.querySelector('app-confirm-dialog dialog')!;
    }

    async function confirm(): Promise<void> {
      [...confirmation().querySelectorAll('button')].at(-1)!.click();
      await fixture.whenStable();
    }

    it('deletes a photo after the confirmation', async () => {
      await setUp();
      images.delete.mockReturnValue(of(undefined));
      await press('Delete photo 2');
      expect(images.delete).not.toHaveBeenCalled();
      await confirm();
      expect(images.delete).toHaveBeenCalledWith('9', '2');
      expect(gallery()).toEqual(['Singing', 'Eating']);
      expect(document.activeElement).toBe(host.querySelector('#church-photos-title'));
    });

    it('deletes the cover', async () => {
      await setUp();
      images.delete.mockReturnValue(of(undefined));
      await press('Delete cover');
      await confirm();
      expect(images.delete).toHaveBeenCalledWith('9', 'c');
      expect(changes).toEqual([{ cover: null, gallery: GALLERY }]);
    });

    it('loads the photos again when someone had already deleted it', async () => {
      await setUp();
      images.delete.mockReturnValue(throwError(() => new AppError('Gone', 'RESOURCE_NOT_FOUND')));
      await press('Delete photo 2');
      await confirm();
      expect(outdated).toBe(1);
      expect(confirmation().open).toBe(false);
    });
  });

  describe('reordering', () => {
    it('moves a photo with its buttons, keeps the focus and says the new place', async () => {
      await setUp();
      images.reorderGallery.mockReturnValue(of([GALLERY[1], GALLERY[0], GALLERY[2]]));
      button('Move photo 2 up')!.focus();
      await press('Move photo 2 up');
      expect(images.reorderGallery).toHaveBeenCalledWith('9', ['2', '1', '3']);
      expect(gallery()).toEqual(['Praying', 'Singing', 'Eating']);
      expect(document.activeElement).toBe(button('Move photo 1 up'));
      expect(host.querySelector('[data-order-status]')!.textContent).toContain('1 of 3');
    });

    it('does nothing at the ends', async () => {
      await setUp();
      expect(button('Move photo 1 up')!.getAttribute('aria-disabled')).toBe('true');
      await press('Move photo 1 up');
      await press('Move photo 3 down');
      expect(images.reorderGallery).not.toHaveBeenCalled();
    });

    it('saves only the last order when the person moves faster than the API', async () => {
      await setUp();
      const first = new Subject<DashboardImage[]>();
      images.reorderGallery.mockReturnValueOnce(first).mockReturnValue(of([]));
      button('Move photo 3 up')!.click();
      fixture.detectChanges();
      button('Move photo 2 up')!.click();
      fixture.detectChanges();
      expect(gallery()).toEqual(['Eating', 'Singing', 'Praying']);
      expect(images.reorderGallery).toHaveBeenCalledTimes(1);

      first.next([]);
      first.complete();
      await fixture.whenStable();
      expect(images.reorderGallery).toHaveBeenCalledTimes(2);
      expect(images.reorderGallery).toHaveBeenLastCalledWith('9', ['3', '1', '2']);
      expect(gallery()).toEqual(['Eating', 'Singing', 'Praying']);
    });

    it('goes back to the saved order when it fails', async () => {
      await setUp();
      images.reorderGallery.mockReturnValue(throwError(() => new AppError('x', 'NETWORK_ERROR')));
      await press('Move photo 1 down');
      expect(gallery()).toEqual(['Singing', 'Praying', 'Eating']);
      expect(host.querySelector('[data-photos-error]')!.textContent).toContain("couldn't be saved");
      expect(outdated).toBe(0);
    });

    it('loads the photos again when someone else changed them', async () => {
      await setUp();
      images.reorderGallery.mockReturnValue(throwError(() => new AppError('x', 'GALLERY_CHANGED')));
      await press('Move photo 1 down');
      expect(outdated).toBe(1);
      expect(host.querySelector('[data-photos-error]')!.textContent).toContain('Someone else');
    });
  });
});
