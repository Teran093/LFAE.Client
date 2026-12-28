import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { ImageFraming } from '../../../core/models/church';
import {
  DashboardChurch,
  ImageKind,
  ImageTranslation,
} from '../../../core/models/dashboard-church';
import { Language } from '../../../core/models/language';
import { ChurchImageService } from '../../../core/services/church-image.service';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { PhotoFraming } from '../../../shared/directives/photo-framing.directive';
import { COVER_RATIOS } from '../../../shared/utils/photo-framing';
import { ChosenPhoto, PhotoFormDialog } from '../photo-form-dialog/photo-form-dialog';
import { PhotoFramingDialog } from '../photo-framing-dialog/photo-framing-dialog';
import {
  findPhoto,
  hasSamePhotos,
  isSamePhoto,
  PhotoDraft,
  PhotoDraftSet,
  rebasePhotos,
  toDraft,
  toDraftSet,
} from './church-photos-model';

/** As in LFAE.Api's ChurchImageService. */
const MAX_GALLERY_PHOTOS = 20;

/** A photo taken out of the page, and its place to put it back. */
interface RemovedPhoto {
  kind: ImageKind;
  photo: PhotoDraft;
  index: number;
}

/**
 * The cover and the gallery of a church. Every change stays on the page until the page calls save(),
 * after saving the church itself: a new one has no id to send the photos to until then.
 */
@Component({
  imports: [
    Button,
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    IconDirective,
    PhotoFormDialog,
    PhotoFraming,
    PhotoFramingDialog,
  ],
  selector: 'app-church-photos',
  templateUrl: './church-photos.html',
  styleUrl: './church-photos.css',
  host: { class: 'block' },
})
export class ChurchPhotos {
  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');
  private readonly formDialog = viewChild.required(PhotoFormDialog);
  private readonly framingDialog = viewChild.required(PhotoFramingDialog);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly images = inject(ChurchImageService);

  /** The church as it was loaded; null for a new one. Loading it again keeps the person's changes. */
  public readonly church = input.required<DashboardChurch | null>();
  public readonly languages = input.required<Language[]>();
  /** Someone else changed the photos: the church has to be loaded again. */
  public readonly outdated = output<void>();

  /** `saved`: what the API has. `draft`: what is on the screen. */
  private readonly photos = linkedSignal<
    DashboardChurch | null,
    { saved: PhotoDraftSet; draft: PhotoDraftSet }
  >({
    source: this.church,
    computation: (church, previous) => {
      const saved = toDraftSet(church);
      const mine = previous?.value;
      return { saved, draft: mine ? rebasePhotos(mine.draft, mine.saved, saved) : saved };
    },
  });

  protected readonly coverRatio = COVER_RATIOS.computer;
  protected readonly maxPhotos = MAX_GALLERY_PHOTOS;
  protected readonly cover = computed(() => this.photos().draft.cover);
  protected readonly gallery = computed(() => this.photos().draft.gallery);
  protected readonly isFull = computed(() => this.gallery().length >= MAX_GALLERY_PHOTOS);

  private readonly removed = signal<RemovedPhoto[]>([]);
  /** The last photo taken out that can still come back: not once the API has deleted it. */
  protected readonly lastRemoved = computed(() =>
    this.removed()
      .filter(({ photo }) => photo.file || findPhoto(this.photos().saved, photo.id))
      .at(-1),
  );
  /** Read aloud after moving a photo. */
  protected readonly orderStatus = signal('');

  private readonly currentProgress = signal<string | null>(null);
  /** How the saving goes ("Uploading photo 2 of 5…"); null when it isn't running. */
  public readonly progress = this.currentProgress.asReadonly();
  /** Whether something on the screen isn't saved yet. */
  public readonly isChanged = computed(
    () => !hasSamePhotos(this.photos().draft, this.photos().saved),
  );

  /** The temporary addresses of the new photos, to free their memory at the end. */
  private readonly temporaryUrls: string[] = [];
  private isDestroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.isDestroyed = true;
      this.temporaryUrls.forEach((url) => URL.revokeObjectURL(url));
    });
  }

  /** Whether leaving now would lose something, also what is in the open dialog. */
  public hasChanges(): boolean {
    const isDialogChanged = this.formDialog().hasChanges() || this.framingDialog().hasChanges();
    return this.isChanged() || isDialogChanged;
  }

  /**
   * Sends what changed, one request at a time, and returns what went wrong or null. After a failure,
   * calling it again sends only what is still missing.
   */
  public async save(churchId: string): Promise<string | null> {
    /** The photo being sent, to name it if it fails. */
    let current: PhotoDraft | null = null;
    try {
      this.currentProgress.set(this.isChanged() ? 'Saving the photos…' : null); // TODO: i18n
      // Deleted first: a full gallery takes no more photos
      for (const photo of this.photosToDelete()) {
        current = photo;
        await this.delete(churchId, photo);
      }
      const uploads = this.photosToUpload();
      for (const [index, { kind, photo }] of uploads.entries()) {
        current = photo;
        // TODO: i18n
        this.currentProgress.set(`Uploading photo ${index + 1} of ${uploads.length}…`);
        await this.upload(churchId, kind, photo);
      }
      for (const photo of this.photosToUpdate()) {
        current = photo;
        await this.update(churchId, photo);
      }
      current = null;
      await this.saveOrder(churchId);
      return null;
    } catch (error) {
      return this.explain(error, current);
    } finally {
      this.currentProgress.set(null);
    }
  }

  /** The photo's texts in the default language, which come first. */
  protected textsOf(photo: PhotoDraft): ImageTranslation | undefined {
    return photo.translations[0];
  }

  /** New, or with changes the API doesn't have yet. */
  protected isPending(photo: PhotoDraft): boolean {
    const saved = findPhoto(this.photos().saved, photo.id);
    return !saved || !isSamePhoto(photo, saved);
  }

  protected onChosen({ kind, photo }: ChosenPhoto): void {
    if (photo.file && !this.temporaryUrls.includes(photo.url)) {
      this.temporaryUrls.push(photo.url);
    }
    if (kind === 'cover') {
      this.changeDraft({ cover: photo });
      // Its place is taken now, so an earlier one can't come back
      this.removed.update((removed) => removed.filter((item) => item.kind !== 'cover'));
      return;
    }
    const gallery = this.gallery();
    const isNew = !gallery.some(({ id }) => id === photo.id);
    this.changeDraft({
      gallery: isNew
        ? [...gallery, photo]
        : gallery.map((current) => (current.id === photo.id ? photo : current)),
    });
  }

  protected onFramed(framing: ImageFraming): void {
    const cover = this.cover();
    if (cover) {
      this.changeDraft({ cover: { ...cover, framing } });
    }
  }

  /** Without a confirmation: it can be undone, and nothing is deleted until the church is saved. */
  protected remove(kind: ImageKind, photo: PhotoDraft): void {
    const index = this.gallery().indexOf(photo);
    this.removed.update((removed) => [...removed, { kind, photo, index }]);
    this.changeDraft(
      kind === 'cover' ? { cover: null } : { gallery: this.gallery().filter((p) => p !== photo) },
    );
    // The pressed button goes with its photo, so the keyboard focus needs another place
    this.title().nativeElement.focus();
  }

  protected undoRemove(): void {
    const last = this.lastRemoved();
    if (!last) {
      return;
    }
    this.removed.update((removed) => removed.filter((item) => item !== last));
    const gallery = [...this.gallery()];
    gallery.splice(last.index, 0, last.photo);
    this.changeDraft(last.kind === 'cover' ? { cover: last.photo } : { gallery });
    this.title().nativeElement.focus();
  }

  protected onDrop({ previousIndex, currentIndex }: CdkDragDrop<unknown>): void {
    this.move(previousIndex, currentIndex);
  }

  /** The buttons do the same as dragging, for the keyboard and for people who can't drag. */
  protected moveWithButton(from: number, step: -1 | 1): void {
    const to = from + step;
    if (!this.move(from, to)) {
      return;
    }
    // Moving a row in the page drops the focus of its buttons: give it back to the same one
    const selector = step < 0 ? '[data-move-up]' : '[data-move-down]';
    afterNextRender(
      () => {
        const rows = this.host.nativeElement.querySelectorAll('[data-photo]');
        rows[to]?.querySelector<HTMLButtonElement>(selector)?.focus();
      },
      { injector: this.injector },
    );
  }

  /** False when there is nowhere to go. */
  private move(from: number, to: number): boolean {
    const gallery = [...this.gallery()];
    if (from === to || to < 0 || to >= gallery.length) {
      return false;
    }
    gallery.splice(to, 0, ...gallery.splice(from, 1));
    this.changeDraft({ gallery });
    this.orderStatus.set(`The photo is now ${to + 1} of ${gallery.length}.`); // TODO: i18n
    return true;
  }

  private changeDraft(changes: Partial<PhotoDraftSet>): void {
    this.photos.update(({ saved, draft }) => ({ saved, draft: { ...draft, ...changes } }));
  }

  /** Not a replaced cover: the API deletes the old one when the new one arrives. */
  private photosToDelete(): PhotoDraft[] {
    const { saved, draft } = this.photos();
    const gallery = saved.gallery.filter((photo) => !findPhoto(draft, photo.id));
    return saved.cover && !draft.cover ? [saved.cover, ...gallery] : gallery;
  }

  private photosToUpload(): ChosenPhoto[] {
    const cover = this.cover();
    const all: ChosenPhoto[] = this.gallery().map((photo) => ({ kind: 'gallery', photo }));
    if (cover) {
      all.unshift({ kind: 'cover', photo: cover });
    }
    return all.filter(({ photo }) => photo.file);
  }

  private photosToUpdate(): PhotoDraft[] {
    const { cover, gallery } = this.photos().draft;
    return [...(cover ? [cover] : []), ...gallery].filter((photo) => this.isPending(photo));
  }

  private async delete(churchId: string, { id }: PhotoDraft): Promise<void> {
    this.stopIfLeft();
    try {
      await firstValueFrom(this.images.delete(churchId, id), { defaultValue: undefined });
    } catch (error) {
      // Someone had already deleted it: that is what the person wanted
      if (!(error instanceof AppError && error.code === 'RESOURCE_NOT_FOUND')) {
        throw error;
      }
      error.markAsHandled();
    }
    this.photos.update(({ saved, draft }) => ({
      saved: {
        cover: saved.cover?.id === id ? null : saved.cover,
        gallery: saved.gallery.filter((photo) => photo.id !== id),
      },
      draft,
    }));
  }

  private async upload(churchId: string, kind: ImageKind, photo: PhotoDraft): Promise<void> {
    this.stopIfLeft();
    const answer = await firstValueFrom(
      this.images.upload(churchId, kind, photo.file!, photo.translations, framingOf(kind, photo)),
    );
    const uploaded = toDraft(answer);
    this.photos.update(({ saved, draft }) =>
      kind === 'cover'
        ? { saved: { ...saved, cover: uploaded }, draft: { ...draft, cover: uploaded } }
        : {
            // The API puts it last; saveOrder() moves it if its place is another one
            saved: { ...saved, gallery: [...saved.gallery, uploaded] },
            draft: { ...draft, gallery: replacePhoto(draft.gallery, photo.id, uploaded) },
          },
    );
  }

  private async update(churchId: string, photo: PhotoDraft): Promise<void> {
    this.stopIfLeft();
    const kind = this.photos().saved.cover?.id === photo.id ? 'cover' : 'gallery';
    await firstValueFrom(
      this.images.update(churchId, photo.id, photo.translations, framingOf(kind, photo)),
    );
    this.photos.update(({ saved, draft }) => ({
      saved: {
        cover: saved.cover?.id === photo.id ? photo : saved.cover,
        gallery: replacePhoto(saved.gallery, photo.id, photo),
      },
      draft,
    }));
  }

  private async saveOrder(churchId: string): Promise<void> {
    const { saved, draft } = this.photos();
    if (draft.gallery.every(({ id }, index) => id === saved.gallery[index]?.id)) {
      return;
    }
    this.stopIfLeft();
    const ids = draft.gallery.map(({ id }) => id);
    await firstValueFrom(this.images.reorderGallery(churchId, ids));
    this.photos.update((photos) => ({ ...photos, saved: draft }));
  }

  /** The person left without saving: what wasn't sent yet must not be. */
  private stopIfLeft(): void {
    if (this.isDestroyed) {
      throw new Error('The page is closed');
    }
  }

  /** What to tell the person, taking them to the photos. */
  private explain(error: unknown, photo: PhotoDraft | null): string {
    if (error instanceof AppError) {
      // The page shows the error itself: the global handler must not notify again
      error.markAsHandled();
    }
    if (!this.isDestroyed) {
      // The page doesn't let the photos take the focus until it knows that the saving ended
      afterNextRender(() => this.title().nativeElement.focus(), { injector: this.injector });
    }
    // TODO: i18n
    switch (error instanceof AppError ? error.code : null) {
      case 'IMAGE_STORAGE_UNAVAILABLE':
        return "Photos can't be saved right now. Try again later.";
      case 'IMAGE_ALT_REQUIRED':
        // The dialog already asks for it, so the default language changed meanwhile
        return "The website's default language has changed. Reload the page and add the photos again.";
      case 'GALLERY_FULL':
      case 'GALLERY_CHANGED':
      case 'RESOURCE_NOT_FOUND':
        this.outdated.emit();
        return 'Someone else has changed these photos meanwhile, so they were loaded again. Check them and save.';
    }
    const name = photo && this.textsOf(photo)?.altText;
    return name
      ? `“${name}” couldn't be saved. Check your connection and save again.`
      : "Their order couldn't be saved. Check your connection and save again.";
  }
}

function replacePhoto(gallery: PhotoDraft[], id: string, by: PhotoDraft): PhotoDraft[] {
  return gallery.map((photo) => (photo.id === id ? by : photo));
}

/** The API refuses a framing on a gallery photo: the website always centres it. */
function framingOf(kind: ImageKind, photo: PhotoDraft): ImageFraming | undefined {
  return kind === 'cover' ? photo.framing : undefined;
}
