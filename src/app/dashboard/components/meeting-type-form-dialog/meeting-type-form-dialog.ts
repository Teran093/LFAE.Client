import {
  afterNextRender,
  Component,
  computed,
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
import { Language } from '../../../core/models/language';
import { MeetingTypeDetail, MeetingTypeRequest } from '../../../core/models/meeting-type';
import { MeetingTypeService } from '../../../core/services/meeting-type.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';

/**
 * Adds a meeting type, in a native modal <dialog>. Don't place it inside another <form>: its own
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
  /** One name per active language, the default first. */
  private readonly model = signal<MeetingTypeRequest>({ translations: [] });

  public readonly languages = input.required<Language[]>();
  public readonly created = output<MeetingTypeDetail>();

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

  /** Opens empty. Only called from a click, so it never runs on the server. */
  public open(): void {
    this.formError.set(null);
    const translations = this.languages()
      .filter((language) => language.active)
      .sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
      .map((language) => ({ languageCode: language.code, name: '' }));
    this.typeForm().reset({ translations });

    this.dialog().nativeElement.showModal();
    // The fields only exist after the next render
    afterNextRender(() => this.dialog().nativeElement.querySelector('input')?.focus(), {
      injector: this.injector,
    });
  }

  public close(): void {
    this.dialog().nativeElement.close();
  }

  protected languageName(code: string): string {
    return this.languages().find((language) => language.code === code)?.name ?? code;
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.formError.set(null);
    await submit(this.typeForm, async () => {
      try {
        await this.create();
      } catch (error) {
        if (error instanceof AppError) {
          // The dialog shows the error itself: the global handler must not notify again
          error.markAsHandled();
        }
        this.formError.set(this.errorMessage(error));
      }
    });
  }

  /** Sends the names, without the languages left empty; then says so and closes. */
  private async create(): Promise<void> {
    const translations = this.model()
      .translations.map(({ languageCode, name }) => ({ languageCode, name: name.trim() }))
      .filter(({ name }) => name !== '');
    const type = await firstValueFrom(this.meetingTypeService.create({ translations }));
    // The default language comes first, and its name is required. TODO: i18n
    this.notifications.success(`${translations[0].name} was added.`);
    this.close();
    this.created.emit(type);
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
      }
    }
    return "The meeting type couldn't be added. Check your connection and try again.";
  }
}
