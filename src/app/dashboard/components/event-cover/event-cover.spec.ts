import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { DashboardImage } from '../../../core/models/dashboard-church';
import { DashboardEvent } from '../../../core/models/dashboard-event';
import { EventCoverService } from '../../../core/services/event-cover.service';
import { PhotoConverterService } from '../../../core/services/photo-converter.service';
import { EventCover } from './event-cover';

const WEBP = new Blob(['webp'], { type: 'image/webp' });

function image(id: string, altText: string): DashboardImage {
  const translations = [{ languageCode: 'en', altText, caption: null }];
  return { id, url: `https://images.example/${id}.webp`, width: 1920, height: 900, translations };
}

const COVER = image('c', 'People singing');

describe('EventCover', () => {
  let fixture: ComponentFixture<EventCover>;
  let host: HTMLElement;
  let covers: Record<'upload' | 'update' | 'delete', ReturnType<typeof vi.fn>>;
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

  async function setUp(cover: DashboardImage | null): Promise<void> {
    covers = { upload: vi.fn(), update: vi.fn(), delete: vi.fn().mockReturnValue(of(null)) };
    outdated = 0;
    TestBed.configureTestingModule({
      providers: [
        { provide: EventCoverService, useValue: covers },
        { provide: PhotoConverterService, useValue: { toWebp: async () => WEBP } },
      ],
    });
    fixture = TestBed.createComponent(EventCover);
    load(cover);
    fixture.componentRef.setInput('languages', [
      { code: 'en', name: 'English', active: true, isDefault: true },
    ]);
    fixture.componentInstance.outdated.subscribe(() => outdated++);
    host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    await fixture.whenStable();
  }

  function load(cover: DashboardImage | null): void {
    fixture.componentRef.setInput('event', { id: '9', cover } as DashboardEvent);
  }

  afterEach(() => host.remove());

  function button(name: string): HTMLButtonElement | undefined {
    return [...host.querySelectorAll('button')].find(
      (b) => b.textContent!.replace(/\s+/g, ' ').trim() === name,
    );
  }

  async function press(name: string): Promise<void> {
    button(name)!.click();
    await fixture.whenStable();
  }

  /** Only the card: the closed dialog keeps the last texts too. */
  function card(): string {
    return host.querySelector('app-cover-card')!.textContent!;
  }

  async function save(): Promise<string | null> {
    const problem = await fixture.componentInstance.save('9');
    await fixture.whenStable();
    return problem;
  }

  /** Chooses a photo in the dialog, keeps it centred and describes it. */
  async function choose(opener: string): Promise<void> {
    await press(opener);
    const box = host.querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(box, 'files', { value: [new File(['jpg'], 'a.jpg')] });
    box.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    const framing = host.querySelector('app-photo-framing-dialog dialog[open]')!;
    [...framing.querySelectorAll('button')].find((b) => b.textContent!.trim() === 'Done')!.click();
    const alt = host.querySelector<HTMLTextAreaElement>('#photo-alt-en')!;
    alt.value = 'A new photo';
    alt.dispatchEvent(new Event('input'));
    host
      .querySelector('app-photo-form-dialog form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  it('sends nothing without changes', async () => {
    await setUp(COVER);
    expect(card()).toContain('People singing');
    expect(fixture.componentInstance.hasChanges()).toBe(false);
    expect(await save()).toBeNull();
    expect(covers.update).not.toHaveBeenCalled();
  });

  it('uploads a chosen photo only when the event is saved', async () => {
    await setUp(null);
    await choose('Add a cover');
    expect(host.textContent).toContain('Not saved yet');
    expect(fixture.componentInstance.isChanged()).toBe(true);
    expect(covers.upload).not.toHaveBeenCalled();

    covers.upload.mockReturnValue(of(image('n', 'A new photo')));
    expect(await save()).toBeNull();
    expect(covers.upload).toHaveBeenCalledExactlyOnceWith(
      '9',
      WEBP,
      [{ languageCode: 'en', altText: 'A new photo', caption: null }],
      { focusX: 50, focusY: 50, zoom: 1 },
    );
    expect(fixture.componentInstance.hasChanges()).toBe(false);
    expect(host.textContent).not.toContain('Not saved yet');
  });

  it('adjusts it without uploading it again', async () => {
    await setUp(COVER);
    await press('Adjust photo');
    const dialog = host.querySelector('app-photo-framing-dialog dialog[open]')!;
    expect(dialog.textContent).toContain('Home and lists of events');
    const slider = dialog.querySelector<HTMLInputElement>('[id$=-x]')!;
    slider.value = '20';
    slider.dispatchEvent(new Event('input'));
    [...dialog.querySelectorAll('button')].find((b) => b.textContent!.trim() === 'Done')!.click();
    await fixture.whenStable();

    covers.update.mockReturnValue(of(COVER));
    await save();
    const framing = { focusX: 20, focusY: 50, zoom: 1 };
    expect(covers.update).toHaveBeenCalledExactlyOnceWith('9', 'c', COVER.translations, framing);
    expect(fixture.componentInstance.isChanged()).toBe(false);
  });

  it('deletes it when the event is saved, and can undo it before', async () => {
    await setUp(COVER);
    await press('Delete cover');
    expect(host.textContent).toContain('will be deleted when you save');
    expect(document.activeElement).toBe(host.querySelector('h2'));
    await press('Undo');
    expect(fixture.componentInstance.isChanged()).toBe(false);

    await press('Delete cover');
    await save();
    expect(covers.delete).toHaveBeenCalledExactlyOnceWith('9', 'c');
    expect(button('Undo')).toBeUndefined();
    expect(button('Add a cover')).toBeDefined();
  });

  it('is fine when someone had already deleted it', async () => {
    await setUp(COVER);
    await press('Delete cover');
    covers.delete.mockReturnValue(throwError(() => new AppError('Gone', 'RESOURCE_NOT_FOUND')));
    expect(await save()).toBeNull();
    expect(fixture.componentInstance.isChanged()).toBe(false);
  });

  it('keeps the photo when it cannot be uploaded, to try again', async () => {
    await setUp(COVER);
    await choose('Replace cover');
    covers.upload.mockReturnValue(throwError(() => new AppError('Offline', 'NETWORK_ERROR')));
    expect(await save()).toContain('Check your connection');
    expect(fixture.componentInstance.isChanged()).toBe(true);

    covers.upload.mockReturnValue(
      throwError(() => new AppError('No storage', 'IMAGE_STORAGE_UNAVAILABLE')),
    );
    expect(await save()).toContain('Try again later');
  });

  it("shows someone else's new cover, but keeps a photo just chosen", async () => {
    await setUp(COVER);
    await press('Delete cover');
    await press('Undo');
    load(image('theirs', 'Their photo'));
    await fixture.whenStable();
    expect(card()).toContain('Their photo');

    await choose('Replace cover');
    load(image('another', 'Another photo'));
    await fixture.whenStable();
    expect(card()).toContain('A new photo');
  });

  it('asks to load the event again when the cover is no longer there', async () => {
    await setUp(COVER);
    await press('Adjust photo');
    const dialog = host.querySelector('app-photo-framing-dialog dialog[open]')!;
    [...dialog.querySelectorAll('button')]
      .find((b) => b.textContent!.trim() === 'Zoom in')!
      .click();
    [...dialog.querySelectorAll('button')].find((b) => b.textContent!.trim() === 'Done')!.click();
    await fixture.whenStable();
    covers.update.mockReturnValue(throwError(() => new AppError('Gone', 'RESOURCE_NOT_FOUND')));
    expect(await save()).toContain('Someone else has changed the cover');
    expect(outdated).toBe(1);
  });
});
