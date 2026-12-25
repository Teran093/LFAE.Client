import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { applyEach, form, FormField, maxLength, submit, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { DashboardImage, ImageKind, ImageTranslation } from '../../../core/models/dashboard-church';
import { Language } from '../../../core/models/language';
import { ChurchImageService } from '../../../core/services/church-image.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PhotoConverterService, PhotoError } from '../../../core/services/photo-converter.service';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';

/** The API refuses wider photos (IMAGE_TOO_WIDE). Only the cover is shown at full width. */
const MAX_WIDTH: Record<ImageKind, number> = { cover: 1920, gallery: 1200 };

/** A language's texts as the form edits them: a text box holds "", never null. */
interface PhotoTextsModel {
  languageCode: string;
  altText: string;
  caption: string;
}

/** A photo just saved, and where it goes. */
export interface SavedPhoto {
  kind: ImageKind;
  photo: DashboardImage;
}

/**
 * Adds a photo to a church, or edits a photo's texts, in a native modal <dialog>. The photo and its
 * description are sent together, so there is never a photo without one.
 */
@Component({
  imports: [Button, FormField, IconDirective],
  selector: 'app-photo-form-dialog',
  templateUrl: './photo-form-dialog.html',
  // Out of the page's flow: the dialog opens in the top layer, and the host would add a gap
  host: { class: 'absolute' },
})
export class PhotoFormDialog {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly chooser = viewChild<ElementRef<HTMLElement>>('chooser');
  private readonly injector = inject(Injector);
  private readonly images = inject(ChurchImageService);
  private readonly converter = inject(PhotoConverterService);
  private readonly notifications = inject(NotificationService);

  public readonly churchId = input.required<string>();
  public readonly languages = input.required<Language[]>();
  public readonly saved = output<SavedPhoto>();

  protected readonly kind = signal<ImageKind>('gallery');
  /** The photo whose texts are edited; null when adding one. */
  protected readonly editing = signal<DashboardImage | null>(null);
  /** The chosen photo, ready to upload. */
  private readonly photo = signal<Blob | null>(null);
  /** The chosen photo's temporary address, only valid in this tab. */
  protected readonly previewUrl = signal<string | null>(null);
  protected readonly isPreparing = signal(false);
  protected readonly photoError = signal<string | null>(null);
  /** A failure that belongs to no field, shown above the buttons. */
  protected readonly formError = signal<string | null>(null);
  protected readonly defaultLanguage = computed(() => this.languages().find((l) => l.isDefault));

  // TODO: i18n
  protected readonly heading = computed(() => {
    if (this.editing()) {
      return 'Texts of the photo';
    }
    return this.kind() === 'cover' ? 'Cover photo' : 'New photo';
  });

  private readonly model = signal<{ texts: PhotoTextsModel[] }>({ texts: [] });
  /** The texts when the dialog opened, to know whether something is different. */
  private startedWith = '';
  /** Counts the photos chosen: a slow conversion must not replace a photo chosen later. */
  private choice = 0;

  // TODO: i18n (messages). The limits are those in LFAE.Api's ImageTranslationRequest
  protected readonly photoForm = form(this.model, (path) => {
    applyEach(path.texts, (item) => {
      maxLength(item.altText, 250, { message: 'Use 250 characters or fewer.' });
      maxLength(item.caption, 150, { message: 'Use 150 characters or fewer.' });
      validate(item.altText, ({ value, valueOf }) => {
        const language = this.defaultLanguage();
        const isDefault = valueOf(item.languageCode) === language?.code;
        if (isDefault && !value().trim()) {
          return { kind: 'required', message: `Describe the photo in ${language?.name}.` };
        }
        return undefined;
      });
    });
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.forgetPhoto());
  }

  /** Opens to add a photo, or to edit the texts of `editing`. */
  public open(kind: ImageKind, editing: DashboardImage | null = null): void {
    this.kind.set(kind);
    this.editing.set(editing);
    this.forgetPhoto();
    this.formError.set(null);
    this.photoForm().reset({ texts: toTextsModel(editing, this.languages()) });
    this.startedWith = JSON.stringify(this.model());
    this.dialog().nativeElement.showModal();
    // The browser would choose "Close". The fields only exist after the next render
    afterNextRender(
      () => {
        const first = this.chooser()?.nativeElement.querySelector('button');
        (first ?? this.dialog().nativeElement.querySelector('textarea'))?.focus();
      },
      { injector: this.injector },
    );
  }

  /** Whether closing now would lose a chosen photo or a text. */
  public hasChanges(): boolean {
    const isOpen = this.dialog().nativeElement.open;
    return isOpen && (this.photo() !== null || JSON.stringify(this.model()) !== this.startedWith);
  }

  protected close(): void {
    // While it uploads, the result would arrive with the dialog gone
    if (!this.photoForm().submitting()) {
      this.dialog().nativeElement.close();
    }
  }

  protected onCancel(event: Event): void {
    if (this.photoForm().submitting()) {
      event.preventDefault();
    }
  }

  protected languageName(code: string): string {
    return this.languages().find((language) => language.code === code)?.name ?? code;
  }

  /** Converts the chosen file and shows how it will look. */
  protected async onFile(event: Event): Promise<void> {
    const box = event.target as HTMLInputElement;
    const file = box.files?.[0];
    if (!file) {
      return;
    }
    this.forgetPhoto();
    const choice = this.choice;
    this.isPreparing.set(true);
    try {
      const photo = await this.converter.toWebp(file, MAX_WIDTH[this.kind()]);
      if (choice === this.choice) {
        this.photo.set(photo);
        this.previewUrl.set(URL.createObjectURL(photo));
      }
    } catch (error) {
      if (choice === this.choice) {
        this.photoError.set(photoProblem(error));
      }
    } finally {
      if (choice === this.choice) {
        this.isPreparing.set(false);
        // Emptied, or choosing the same file again would not count as a change
        box.value = '';
      }
    }
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.formError.set(null);
    const isPhotoMissing = !this.editing() && !this.photo();
    if (isPhotoMissing && !this.photoError()) {
      this.photoError.set(
        this.isPreparing() ? 'Wait until the photo is ready.' : 'Choose a photo.', // TODO: i18n
      );
    }
    await submit(this.photoForm, async () => {
      if (isPhotoMissing) {
        return;
      }
      try {
        await this.send();
      } catch (error) {
        if (error instanceof AppError) {
          // The dialog shows the error itself: the global handler must not notify again
          error.markAsHandled();
        }
        this.formError.set(errorMessage(error));
      }
    });
    if (isPhotoMissing) {
      this.chooser()?.nativeElement.querySelector('button')?.focus();
    } else {
      this.photoForm().errorSummary()[0]?.fieldTree().focusBoundControl();
    }
  }

  private async send(): Promise<void> {
    const editing = this.editing();
    const texts = toTranslations(this.model().texts);
    const answer = editing
      ? this.images.updateTexts(this.churchId(), editing.id, texts)
      : this.images.upload(this.churchId(), this.kind(), this.photo()!, texts);
    const photo = await firstValueFrom(answer);
    this.dialog().nativeElement.close();
    this.forgetPhoto();
    // TODO: i18n
    this.notifications.success(editing ? 'The texts were saved.' : 'The photo was added.');
    this.saved.emit({ kind: this.kind(), photo });
  }

  /** Drops the chosen photo, also one still being prepared, and frees its memory. */
  private forgetPhoto(): void {
    this.choice++;
    const url = this.previewUrl();
    if (url) {
      URL.revokeObjectURL(url);
    }
    this.previewUrl.set(null);
    this.photo.set(null);
    this.photoError.set(null);
    this.isPreparing.set(false);
  }
}

/**
 * One item per active language, the default first, plus the inactive ones with texts: saving
 * replaces all of them, so one left out would be deleted.
 */
function toTextsModel(photo: DashboardImage | null, languages: Language[]): PhotoTextsModel[] {
  const saved = new Map(photo?.translations.map((texts) => [texts.languageCode, texts]));
  return [...languages]
    .sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
    .filter((language) => language.active || saved.has(language.code))
    .map(({ code }) => ({
      languageCode: code,
      altText: saved.get(code)?.altText ?? '',
      caption: saved.get(code)?.caption ?? '',
    }));
}

/** The texts as the API stores them, without the languages left empty. */
function toTranslations(texts: PhotoTextsModel[]): ImageTranslation[] {
  return texts
    .map(({ languageCode, altText, caption }) => ({
      languageCode,
      altText: altText.trim() || null,
      caption: caption.trim() || null,
    }))
    .filter(({ altText, caption }) => altText || caption);
}

/** Why the chosen file can't be used. */
function photoProblem(error: unknown): string {
  // TODO: i18n
  switch (error instanceof PhotoError ? error.problem : null) {
    case 'unsupported-browser':
      return "This browser can't prepare photos for the website. Use Chrome, Edge or Firefox on a computer.";
    case 'too-large':
      return 'This photo is too heavy, even after making it smaller. Choose another one.';
    default:
      return "This file couldn't be opened. Choose a JPG or PNG photo.";
  }
}

function errorMessage(error: unknown): string {
  // TODO: i18n
  if (error instanceof AppError) {
    switch (error.code) {
      case 'IMAGE_STORAGE_UNAVAILABLE':
        return "Photos can't be stored yet. Everything else on this page can be saved.";
      case 'GALLERY_FULL':
        return 'The gallery is full. Delete a photo before adding another one.';
      case 'IMAGE_ALT_REQUIRED':
        // The form already asks for it, so the default language changed meanwhile
        return "The website's default language has changed. Reload the page and try again.";
      case 'RESOURCE_NOT_FOUND':
        return 'Someone has deleted this photo or moved the church to the trash. Reload the page.';
    }
  }
  return "The photo couldn't be saved. Check your connection and try again.";
}
