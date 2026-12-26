import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { applyEach, form, FormField, maxLength, submit, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { Language } from '../../../core/models/language';
import {
  MeetingTypeDetail,
  MeetingTypeRequest,
  MeetingTypeSummary,
  MeetingTypeTranslation,
} from '../../../core/models/meeting-type';
import { MeetingTypeService } from '../../../core/services/meeting-type.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';

/**
 * Adds a meeting type or edits its names, in a native modal <dialog>. Don't place it inside another <form>: its own
 * submit event would reach that one too.
 */
@Component({
  imports: [Button, FormField, IconDirective],
  selector: 'app-meeting-type-form-dialog',
  templateUrl: './meeting-type-form-dialog.html',
  // Out of the page's flow: the dialog opens in the top layer, and the host would add a gap
  host: { class: 'absolute' },
})
export class MeetingTypeFormDialog {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly injector = inject(Injector);
  private readonly meetingTypeService = inject(MeetingTypeService);
  private readonly notifications = inject(NotificationService);
  /** One name per language shown, the default first. */
  private readonly model = signal<MeetingTypeRequest>({ translations: [] });

  public readonly languages = input.required<Language[]>();
  /** A type was added; not when one is edited. */
  public readonly created = output<MeetingTypeDetail>();

  /** The type being edited, as the list has it; null when adding. */
  protected readonly editing = signal<MeetingTypeSummary | null>(null);
  /** Back to undefined when the dialog closes, so opening the same type again asks for it again. */
  private readonly requestedId = signal<string | undefined>(undefined);
  /** Every name of the type being edited: the list only has the default language's. */
  protected readonly detail = this.meetingTypeService.detailResource(this.requestedId);
  /** False while the names of the type being edited load. */
  protected readonly isReady = signal(false);

  /** A failure that belongs to no field, shown above the buttons. */
  protected readonly formError = signal<string | null>(null);
  protected readonly defaultLanguage = computed(() => this.languages().find((l) => l.isDefault));

  // TODO: i18n (messages). The limit is the one in LFAE.Api's MeetingTypeTranslationRequest
  protected readonly typeForm = form(this.model, (path) => {
    applyEach(path.translations, (item) => {
      maxLength(item.name, 100, { message: 'Use 100 characters or fewer.' });
      validate(item.name, ({ value, valueOf }) => {
        const language = this.defaultLanguage();
        const isDefault = valueOf(item.languageCode) === language?.code;
        if (isDefault && !value().trim()) {
          return { kind: 'required', message: `Enter the name in ${language?.name}.` };
        }
        return undefined;
      });
    });
  });

  constructor() {
    effect(() => {
      const type = this.detail.hasValue() ? this.detail.value() : undefined;
      if (type) {
        // Only the answer fills the form: a list that reloads must not erase what is typed
        untracked(() => this.start(type.translations));
      }
    });
  }

  /**
   * Opens empty to add a type, or with `type`'s names to edit them.
   * Only called from a click, so it never runs on the server.
   */
  public open(type: MeetingTypeSummary | null = null): void {
    this.editing.set(type);
    this.formError.set(null);
    this.isReady.set(false);
    this.requestedId.set(type?.id);
    this.dialog().nativeElement.showModal();
    if (!type) {
      this.start([]);
    }
  }

  public close(): void {
    this.dialog().nativeElement.close();
  }

  protected onClose(): void {
    this.requestedId.set(undefined);
  }

  protected languageName(code: string): string {
    return this.languages().find((language) => language.code === code)?.name ?? code;
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.formError.set(null);
    await submit(this.typeForm, async () => {
      try {
        const type = this.editing();
        if (type) {
          await this.saveNames(type.id);
        } else {
          await this.create();
        }
      } catch (error) {
        if (error instanceof AppError) {
          // The dialog shows the error itself: the global handler must not notify again
          error.markAsHandled();
        }
        this.formError.set(this.errorMessage(error));
      }
    });
  }

  /**
   * Shows a field per active language, plus the inactive ones with a name: saving replaces all of
   * them, so one left out would be deleted.
   */
  private start(saved: MeetingTypeTranslation[]): void {
    const names = new Map(saved.map(({ languageCode, name }) => [languageCode, name]));
    const translations = this.languages()
      .filter((language) => language.active || names.has(language.code))
      .sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
      .map(({ code }) => ({ languageCode: code, name: names.get(code) ?? '' }));
    this.typeForm().reset({ translations });
    this.isReady.set(true);
    // The fields only exist after the next render
    afterNextRender(() => this.dialog().nativeElement.querySelector('input')?.focus(), {
      injector: this.injector,
    });
  }

  /** The names as the API stores them: trimmed, and without the languages left empty. */
  private filledNames(): MeetingTypeTranslation[] {
    return this.model()
      .translations.map(({ languageCode, name }) => ({ languageCode, name: name.trim() }))
      .filter(({ name }) => name !== '');
  }

  /** Sends the new type; then says so and closes. */
  private async create(): Promise<void> {
    const translations = this.filledNames();
    const type = await firstValueFrom(this.meetingTypeService.create({ translations }));
    // The default language comes first, and its name is required. TODO: i18n
    this.notifications.success(`${translations[0].name} was added.`);
    this.close();
    this.created.emit(type);
  }

  /** Sends all the names, if any changed; then says so and closes. */
  private async saveNames(id: string): Promise<void> {
    const translations = this.filledNames();
    if (this.hasSameNames(translations)) {
      // No request and no message: just close
      this.close();
      return;
    }
    await firstValueFrom(this.meetingTypeService.update(id, { translations }));
    this.notifications.success(`${translations[0].name}'s names were saved.`); // TODO: i18n
    this.close();
  }

  private hasSameNames(names: MeetingTypeTranslation[]): boolean {
    const saved = this.detail.hasValue() ? this.detail.value().translations : [];
    const savedNames = new Map(saved.map(({ languageCode, name }) => [languageCode, name]));
    return (
      savedNames.size === names.length &&
      names.every(({ languageCode, name }) => savedNames.get(languageCode) === name)
    );
  }

  private errorMessage(error: unknown): string {
    // TODO: i18n
    if (error instanceof AppError) {
      switch (error.code) {
        case 'MEETING_TYPE_NAME_TAKEN':
          return 'Another meeting type already has one of these names.';
        case 'MEETING_TYPE_NAME_REQUIRED':
          // The form already asks for that name, so the default language changed meanwhile
          return "The website's default language has changed. Reload the page and try again.";
        case 'RESOURCE_NOT_FOUND':
          this.meetingTypeService.meetingTypes.reload();
          return 'Someone has deleted this meeting type.';
      }
    }
    return this.editing()
      ? "The names couldn't be saved. Check your connection and try again."
      : "The meeting type couldn't be added. Check your connection and try again.";
  }
}
