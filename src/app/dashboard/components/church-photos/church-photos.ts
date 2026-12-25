import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import {
  afterNextRender,
  Component,
  computed,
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
import {
  ChurchPhotoSet,
  DashboardChurch,
  DashboardImage,
  ImageTranslation,
} from '../../../core/models/dashboard-church';
import { Language } from '../../../core/models/language';
import { ChurchImageService } from '../../../core/services/church-image.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import { PhotoFormDialog, SavedPhoto } from '../photo-form-dialog/photo-form-dialog';

/** As in LFAE.Api's ChurchImageService. */
const MAX_GALLERY_PHOTOS = 20;

/**
 * The cover and the gallery of a saved church. Every change is saved at once, apart from the church
 * form, so it lives outside that form.
 */
@Component({
  imports: [
    Button,
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    ConfirmDialog,
    IconDirective,
    PhotoFormDialog,
  ],
  selector: 'app-church-photos',
  templateUrl: './church-photos.html',
  styleUrl: './church-photos.css',
  host: { class: 'block' },
})
export class ChurchPhotos {
  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');
  private readonly formDialog = viewChild.required(PhotoFormDialog);
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly images = inject(ChurchImageService);
  private readonly notifications = inject(NotificationService);

  public readonly church = input.required<DashboardChurch>();
  public readonly languages = input.required<Language[]>();
  /** The photos after a change: the page keeps them with the church. */
  public readonly changed = output<ChurchPhotoSet>();
  /** Someone else changed the photos: the church has to be loaded again. */
  public readonly outdated = output<void>();

  protected readonly maxPhotos = MAX_GALLERY_PHOTOS;
  protected readonly cover = computed(() => this.church().cover);
  /** In the order on the screen, which goes ahead of the saved one while it is being saved. */
  protected readonly gallery = linkedSignal(() => this.church().gallery);
  protected readonly isFull = computed(() => this.gallery().length >= MAX_GALLERY_PHOTOS);

  /** What went wrong with the order or a deletion. */
  protected readonly error = signal<string | null>(null);
  /** Read aloud after moving a photo. */
  protected readonly orderStatus = signal('');
  private isSavingOrder = false;

  protected readonly deleting = signal<DashboardImage | null>(null);
  protected readonly isDeleting = signal(false);
  protected readonly deleteError = signal<string | null>(null);

  /** Whether the open dialog holds a photo or a text not saved yet. */
  public hasChanges(): boolean {
    return this.formDialog().hasChanges();
  }

  /** The photo's texts in the default language, which come first. */
  protected textsOf(photo: DashboardImage): ImageTranslation | undefined {
    return photo.translations[0];
  }

  protected onSaved({ kind, photo }: SavedPhoto): void {
    this.error.set(null);
    if (kind === 'cover') {
      this.changed.emit({ cover: photo, gallery: this.gallery() });
      return;
    }
    const gallery = this.gallery();
    const isNew = !gallery.some(({ id }) => id === photo.id);
    this.changed.emit({
      cover: this.cover(),
      gallery: isNew
        ? [...gallery, photo]
        : gallery.map((current) => (current.id === photo.id ? photo : current)),
    });
  }

  protected askToDelete(photo: DashboardImage): void {
    this.deleting.set(photo);
    this.deleteError.set(null);
    this.confirmDialog().open();
  }

  protected async delete(): Promise<void> {
    const photo = this.deleting();
    if (!photo) {
      return;
    }
    this.isDeleting.set(true);
    this.deleteError.set(null);
    this.error.set(null);
    try {
      await firstValueFrom(this.images.delete(this.church().id, photo.id), {
        defaultValue: undefined,
      });
      this.closeConfirmation();
      this.notifications.success('The photo was deleted.'); // TODO: i18n
      this.changed.emit({
        cover: this.cover()?.id === photo.id ? null : this.cover(),
        gallery: this.gallery().filter(({ id }) => id !== photo.id),
      });
    } catch (error) {
      this.markAsHandled(error);
      if (error instanceof AppError && error.code === 'RESOURCE_NOT_FOUND') {
        this.closeConfirmation();
        this.error.set('Someone had already deleted that photo.'); // TODO: i18n
        this.outdated.emit();
      } else {
        // TODO: i18n
        this.deleteError.set("That didn't work. Check your connection and try again.");
      }
    } finally {
      this.isDeleting.set(false);
    }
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

  /** Shows the new order at once and saves it behind. False when there is nowhere to go. */
  private move(from: number, to: number): boolean {
    const gallery = [...this.gallery()];
    if (from === to || to < 0 || to >= gallery.length) {
      return false;
    }
    gallery.splice(to, 0, ...gallery.splice(from, 1));
    this.gallery.set(gallery);
    this.error.set(null);
    this.orderStatus.set(`The photo is now ${to + 1} of ${gallery.length}.`); // TODO: i18n
    void this.saveOrder();
    return true;
  }

  /**
   * One request at a time: two together could arrive in the wrong order. What moves meanwhile is
   * sent when the first one ends, and only as it was left at the end.
   */
  private async saveOrder(): Promise<void> {
    if (this.isSavingOrder) {
      return;
    }
    this.isSavingOrder = true;
    const before = this.church().gallery;
    let saved = before;
    try {
      while (this.gallery() !== saved) {
        const sent = this.gallery();
        const ids = sent.map(({ id }) => id);
        await firstValueFrom(this.images.reorderGallery(this.church().id, ids));
        saved = sent;
      }
    } catch (error) {
      this.markAsHandled(error);
      this.orderStatus.set('');
      this.gallery.set(saved);
      // TODO: i18n
      if (error instanceof AppError && error.code === 'GALLERY_CHANGED') {
        this.error.set('Someone else has changed these photos, so they were loaded again.');
        this.outdated.emit();
      } else {
        this.error.set("The order couldn't be saved. Check your connection and try again.");
      }
    } finally {
      this.isSavingOrder = false;
    }
    if (saved !== before) {
      this.changed.emit({ cover: this.cover(), gallery: saved });
    }
  }

  private closeConfirmation(): void {
    this.confirmDialog().close();
    // The pressed button goes with its photo, so the keyboard focus needs another place
    this.title().nativeElement.focus();
  }

  /** The section shows the error itself: the global handler must not notify again. */
  private markAsHandled(error: unknown): void {
    if (error instanceof AppError) {
      error.markAsHandled();
    }
  }
}
