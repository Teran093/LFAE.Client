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
import { DashboardEvent } from '../../../core/models/dashboard-event';
import { Language } from '../../../core/models/language';
import { EventCoverService } from '../../../core/services/event-cover.service';
import { Button } from '../../../shared/components/button/button';
import { isSamePhoto, PhotoDraft, toDraft } from '../church-photos/church-photos-model';
import { CoverCard } from '../cover-card/cover-card';
import { ChosenPhoto, PhotoFormDialog } from '../photo-form-dialog/photo-form-dialog';
import { PhotoFramingDialog } from '../photo-framing-dialog/photo-framing-dialog';

/**
 * The cover of an event. Its changes stay on the page until the page calls save(), after saving the
 * event itself: a new one has no id to send the photo to until then. Like ChurchPhotos, with one photo.
 */
@Component({
  imports: [Button, CoverCard, PhotoFormDialog, PhotoFramingDialog],
  selector: 'app-event-cover',
  templateUrl: './event-cover.html',
  host: { class: 'block' },
})
export class EventCover {
  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');
  private readonly formDialog = viewChild.required(PhotoFormDialog);
  private readonly framingDialog = viewChild.required(PhotoFramingDialog);
  private readonly injector = inject(Injector);
  private readonly covers = inject(EventCoverService);

  /** The event as it was loaded; null for a new one. Loading it again keeps a photo just chosen. */
  public readonly event = input.required<DashboardEvent | null>();
  public readonly languages = input.required<Language[]>();
  /** Someone else changed the cover: the event has to be loaded again. */
  public readonly outdated = output<void>();

  /** `saved`: what the API has. `draft`: what is on the screen. */
  private readonly photos = linkedSignal<
    DashboardEvent | null,
    { saved: PhotoDraft | null; draft: PhotoDraft | null }
  >({
    source: this.event,
    computation: (event, previous) => {
      const saved = event?.cover ? toDraft(event.cover) : null;
      const mine = previous?.value;
      const isMineKept = mine && (mine.draft?.file || mine.saved?.id === saved?.id);
      return { saved, draft: isMineKept ? mine.draft : saved };
    },
  });
  protected readonly cover = computed(() => this.photos().draft);
  /** Whether something on the screen isn't saved yet. */
  public readonly isChanged = computed(() => {
    const { saved, draft } = this.photos();
    return saved && draft ? !isSamePhoto(saved, draft) : saved !== draft;
  });

  /** The cover taken out of the page, to put it back. */
  protected readonly removed = signal<PhotoDraft | null>(null);

  /** The temporary addresses of the chosen photos, to free their memory at the end. */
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

  /** Sends what changed, and returns what went wrong or null. After a failure, call it again. */
  public async save(eventId: string): Promise<string | null> {
    // isDestroyed: the person left without saving
    if (!this.isChanged() || this.isDestroyed) {
      return null;
    }
    const { saved, draft } = this.photos();
    try {
      const now = await this.send(eventId, saved, draft);
      this.photos.set({ saved: now, draft: now });
      this.removed.set(null);
      return null;
    } catch (error) {
      return this.explain(error);
    }
  }

  protected onChosen({ photo }: ChosenPhoto): void {
    if (photo.file && !this.temporaryUrls.includes(photo.url)) {
      this.temporaryUrls.push(photo.url);
    }
    this.changeDraft(photo);
    // Its place is taken now, so the earlier one can't come back
    this.removed.set(null);
  }

  protected onFramed(framing: ImageFraming): void {
    const cover = this.cover();
    if (cover) {
      this.changeDraft({ ...cover, framing });
    }
  }

  /** Without a confirmation: it can be undone, and nothing is deleted until the event is saved. */
  protected remove(photo: PhotoDraft): void {
    this.removed.set(photo);
    this.changeDraft(null);
    // The pressed button goes with its photo, so the keyboard focus needs another place
    this.title().nativeElement.focus();
  }

  protected undoRemove(): void {
    this.changeDraft(this.removed());
    this.removed.set(null);
    this.title().nativeElement.focus();
  }

  private changeDraft(draft: PhotoDraft | null): void {
    this.photos.update(({ saved }) => ({ saved, draft }));
  }

  /** The one request that makes the API's cover like the one on the screen. Returns what it has now. */
  private async send(
    eventId: string,
    saved: PhotoDraft | null,
    draft: PhotoDraft | null,
  ): Promise<PhotoDraft | null> {
    if (draft?.file) {
      const { file, translations, framing } = draft;
      // The API deletes the old one when this one arrives
      return toDraft(
        await firstValueFrom(this.covers.upload(eventId, file, translations, framing)),
      );
    }
    if (draft) {
      const { id, translations, framing } = draft;
      await firstValueFrom(this.covers.update(eventId, id, translations, framing));
      return draft;
    }
    try {
      await firstValueFrom(this.covers.delete(eventId, saved!.id), { defaultValue: undefined });
    } catch (error) {
      // Someone had already deleted it: that is what the person wanted
      if (!(error instanceof AppError && error.code === 'RESOURCE_NOT_FOUND')) {
        throw error;
      }
      error.markAsHandled();
    }
    return null;
  }

  /** What to tell the person, taking them to the cover. */
  private explain(error: unknown): string {
    if (error instanceof AppError) {
      // The page shows the error itself: the global handler must not notify again
      error.markAsHandled();
    }
    if (!this.isDestroyed) {
      // The page doesn't let the cover take the focus until it knows that the saving ended
      afterNextRender(() => this.title().nativeElement.focus(), { injector: this.injector });
    }
    // TODO: i18n
    switch (error instanceof AppError ? error.code : null) {
      case 'IMAGE_STORAGE_UNAVAILABLE':
        return "Photos can't be saved right now. Try again later.";
      case 'IMAGE_ALT_REQUIRED':
        // The dialog already asks for it, so the default language changed meanwhile
        return "The website's default language has changed. Reload the page and add the cover again.";
      case 'RESOURCE_NOT_FOUND':
        this.outdated.emit();
        return 'Someone else has changed the cover meanwhile, so it was loaded again. Check it and save.';
    }
    return 'Check your connection and save again.';
  }
}
