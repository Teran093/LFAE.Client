import {
  Component,
  computed,
  ElementRef,
  ErrorHandler,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { Language, LanguageUpdate } from '../../../core/models/language';
import { AuthService } from '../../../core/services/auth.service';
import { CountryService } from '../../../core/services/country.service';
import { LanguageService } from '../../../core/services/language.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Button } from '../../../shared/components/button/button';
import { reloadOnReturn } from '../../../shared/utils/reload-on-return';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';

/**
 * The website's languages: which are active and which is the default. Everyone reads them; only
 * owners change them. There is no "add": a new language also needs the website's texts translated.
 */
@Component({
  imports: [Button, ConfirmDialog],
  selector: 'app-languages-section',
  templateUrl: './languages-section.html',
  host: { class: 'block' },
})
export class LanguagesSection {
  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  private readonly languageService = inject(LanguageService);
  private readonly countries = inject(CountryService).countries;
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);
  private readonly errorHandler = inject(ErrorHandler);

  protected readonly languages = this.languageService.languages;
  /** Only decides what to show: the API refuses anyone else anyway. */
  protected readonly isOwner = computed(() => this.auth.user()?.role === 'owner');

  /** The languages, the default first; none while loading or after an error. */
  protected readonly list = computed(() => {
    const languages = this.languages.hasValue() ? this.languages.value() : [];
    return [...languages].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  });

  protected readonly isSaving = signal(false);
  /** The language waiting for confirmation to be the default, and why that failed. */
  protected readonly newDefault = signal<Language | null>(null);
  protected readonly defaultError = signal<string | null>(null);

  /** Countries that would show their code ("BE"), as they have no name in the new default. */
  protected readonly unnamedCountries = computed(() => {
    const code = this.newDefault()?.code;
    if (!code || !this.countries.hasValue()) {
      return 0;
    }
    return this.countries
      .value()
      .filter((country) => !country.translations.some((t) => t.languageCode === code)).length;
  });

  constructor() {
    reloadOnReturn(this.languages);
  }

  /** Turns a language on or off at once: it's easy to undo, so there is no confirmation. */
  protected async toggle(language: Language): Promise<void> {
    // Until the list reloads, the switch still shows the old state: another press would repeat it
    if (this.isSaving() || this.languages.isLoading()) {
      return;
    }
    const active = !language.active;
    try {
      await this.save(language, { active, isDefault: false });
      // TODO: i18n
      this.notifications.success(
        active ? `${language.name} is active now.` : `${language.name} is off now.`,
      );
    } catch (error) {
      this.errorHandler.handleError(error);
      // Someone else may have changed it meanwhile
      this.languages.reload();
    }
  }

  protected askToMakeDefault(language: Language): void {
    this.newDefault.set(language);
    this.defaultError.set(null);
    this.confirmDialog().open();
  }

  /** Makes the confirmed language the default; on failure the confirmation stays open. */
  protected async makeDefault(): Promise<void> {
    const language = this.newDefault();
    if (!language) {
      return;
    }
    this.defaultError.set(null);
    try {
      await this.save(language, { active: true, isDefault: true });
      this.confirmDialog().close();
      // The pressed button disappears, so the keyboard focus needs another place
      this.title().nativeElement.focus();
      this.notifications.success(`${language.name} is the default language now.`); // TODO: i18n
      // The API names the countries in the default language
      this.countries.reload();
    } catch (error) {
      if (error instanceof AppError) {
        // The confirmation shows the error itself: the global handler must not notify again
        error.markAsHandled();
      }
      // TODO: i18n
      this.defaultError.set("That didn't work. Check your connection and try again.");
      this.languages.reload();
    }
  }

  private async save(language: Language, changes: LanguageUpdate): Promise<void> {
    this.isSaving.set(true);
    try {
      await firstValueFrom(this.languageService.update(language.code, changes), {
        defaultValue: undefined,
      });
    } finally {
      this.isSaving.set(false);
    }
  }
}
