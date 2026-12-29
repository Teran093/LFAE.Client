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
import { ImageFraming } from '../../../core/models/church';
import { ImageKind, ImageTranslation } from '../../../core/models/dashboard-church';
import { Language } from '../../../core/models/language';
import { PhotoConverterService, PhotoError } from '../../../core/services/photo-converter.service';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { PhotoFraming } from '../../../shared/directives/photo-framing.directive';
import { CENTRED, COVER_RATIOS } from '../../../shared/utils/photo-framing';
import { PhotoDraft } from '../church-photos/church-photos-model';
import { CoverSubject, PhotoFramingDialog } from '../photo-framing-dialog/photo-framing-dialog';

/** The API refuses wider photos (IMAGE_TOO_WIDE). Only the cover is shown at full width. */
const MAX_WIDTH: Record<ImageKind, number> = { cover: 1920, gallery: 1200 };

/** A language's texts as the form edits them: a text box holds "", never null. */
interface PhotoTextsModel {
  languageCode: string;
  altText: string;
  caption: string;
}

/** A photo added or edited in the dialog, and where it goes. */
export interface ChosenPhoto {
  kind: ImageKind;
  photo: PhotoDraft;
}

/** Makes up ids for the photos the API doesn't have yet. */
let nextId = 0;

/**
 * Chooses a photo for a church or an event, or edits a photo's texts, in a native modal <dialog>. It
 * sends nothing: the page keeps the photo until the church or the event is saved.
 */
@Component({
  imports: [Button, FormField, IconDirective, PhotoFraming, PhotoFramingDialog],
  selector: 'app-photo-form-dialog',
  templateUrl: './photo-form-dialog.html',
  // Out of the page's flow: the dialog opens in the top layer, and the host would add a gap
  host: { class: 'absolute' },
})
export class PhotoFormDialog {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly chooser = viewChild<ElementRef<HTMLElement>>('chooser');
  private readonly framingDialog = viewChild.required(PhotoFramingDialog);
  private readonly injector = inject(Injector);
  private readonly converter = inject(PhotoConverterService);

  /** Whose photo it is. */
  public readonly subject = input.required<CoverSubject>();
  public readonly languages = input.required<Language[]>();
  public readonly chosen = output<ChosenPhoto>();

  protected readonly kind = signal<ImageKind>('gallery');
  /** The photo whose texts are edited; null when adding one. */
  protected readonly editing = signal<PhotoDraft | null>(null);
  /** The chosen photo, already converted. */
  private readonly photo = signal<Blob | null>(null);
  /** The chosen photo's temporary address, only valid in this tab. */
  protected readonly previewUrl = signal<string | null>(null);
  /** Which part of a new cover stays in view. */
  protected readonly framing = signal<ImageFraming>(CENTRED);
  protected readonly coverRatio = COVER_RATIOS.computer;
  protected readonly isPreparing = signal(false);
  protected readonly photoError = signal<string | null>(null);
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
  public open(kind: ImageKind, editing: PhotoDraft | null = null): void {
    this.kind.set(kind);
    this.editing.set(editing);
    this.forgetPhoto();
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
    this.dialog().nativeElement.close();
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
        // The website shows only a part of a cover, so the person chooses it at once
        if (this.kind() === 'cover') {
          this.adjust();
        }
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

  protected adjust(): void {
    this.framingDialog().open(this.previewUrl()!, this.framing());
  }

  protected async accept(event: Event): Promise<void> {
    event.preventDefault();
    const isPhotoMissing = !this.editing() && !this.photo();
    if (isPhotoMissing && !this.photoError()) {
      this.photoError.set(
        this.isPreparing() ? 'Wait until the photo is ready.' : 'Choose a photo.', // TODO: i18n
      );
    }
    // submit() shows what is missing in the texts, and runs this only when they are right
    await submit(this.photoForm, async () => {
      if (!isPhotoMissing) {
        this.handOver();
      }
    });
    if (isPhotoMissing) {
      this.chooser()?.nativeElement.querySelector('button')?.focus();
    } else {
      this.photoForm().errorSummary()[0]?.fieldTree().focusBoundControl();
    }
  }

  /** Gives the photo to the page and closes. */
  private handOver(): void {
    const translations = toTranslations(this.model().texts);
    const photo: PhotoDraft = {
      ...(this.editing() ?? {
        id: `new-${nextId++}`,
        url: this.previewUrl()!,
        width: null,
        height: null,
        framing: this.framing(),
        file: this.photo(),
      }),
      translations,
    };
    // The page shows the preview from now on, so its address must stay valid
    this.previewUrl.set(null);
    this.forgetPhoto();
    this.close();
    this.chosen.emit({ kind: this.kind(), photo });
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
    this.framing.set(CENTRED);
    this.photoError.set(null);
    this.isPreparing.set(false);
  }
}

/**
 * One item per active language, the default first, plus the inactive ones with texts: saving
 * replaces all of them, so one left out would be deleted.
 */
function toTextsModel(photo: PhotoDraft | null, languages: Language[]): PhotoTextsModel[] {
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
