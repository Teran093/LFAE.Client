import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { CountrySummary } from '../../../core/models/country';
import { AuthService } from '../../../core/services/auth.service';
import { CountryService } from '../../../core/services/country.service';
import { LanguageService } from '../../../core/services/language.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Button } from '../../../shared/components/button/button';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { reloadOnReturn } from '../../../shared/utils/reload-on-return';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import { CountryChurchesDialog } from '../country-churches-dialog/country-churches-dialog';
import { CountryFormDialog } from '../country-form-dialog/country-form-dialog';

/** The countries churches can be in. Everyone reads them; only owners change them. */
@Component({
  imports: [
    Button,
    ConfirmDialog,
    CountryChurchesDialog,
    CountryFormDialog,
    EmptyState,
    IconDirective,
  ],
  selector: 'app-countries-section',
  templateUrl: './countries-section.html',
  host: { class: 'block' },
})
export class CountriesSection {
  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');
  private readonly confirmDialog = viewChild.required(ConfirmDialog);
  private readonly churchesDialog = viewChild.required(CountryChurchesDialog);
  private readonly countryService = inject(CountryService);
  private readonly languages = inject(LanguageService).languages;
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);

  protected readonly countries = this.countryService.countries;
  /** Only decides what to show: the API refuses anyone else anyway. */
  protected readonly isOwner = computed(() => this.auth.user()?.role === 'owner');

  /** The countries, or none while loading or after an error (value() throws in that state). */
  protected readonly list = computed(() =>
    this.countries.hasValue() ? this.countries.value() : [],
  );

  /** Each language by its code, to name the languages of the translations. */
  private readonly languagesByCode = computed(() => {
    const languages = this.languages.hasValue() ? this.languages.value() : [];
    return new Map(languages.map((language) => [language.code, language]));
  });

  /** The form asks for a name per language, so it needs the languages (and the default) loaded. */
  protected readonly canOpenForm = computed(
    () => this.isOwner() && [...this.languagesByCode().values()].some((l) => l.isDefault),
  );

  /** The country waiting for confirmation, the delete's progress and its error. */
  protected readonly countryToDelete = signal<CountrySummary | null>(null);
  protected readonly isDeleting = signal(false);
  protected readonly deleteError = signal<string | null>(null);

  constructor() {
    // Churches added or moved elsewhere change the counts. It does nothing while still loading
    this.countries.reload();
    reloadOnReturn(this.countries);
  }

  /** The names in the other languages, e.g. "Bélgica (Spanish), Belgien (German)". */
  protected otherNames(country: CountrySummary): string {
    const names: string[] = [];
    for (const translation of country.translations) {
      const language = this.languagesByCode().get(translation.languageCode);
      // The row's title is already the name in the default language
      if (!language?.isDefault) {
        const languageName = language?.name ?? translation.languageCode;
        names.push(`${translation.name} (${languageName})`);
      }
    }
    return names.join(', ');
  }

  protected showChurches(country: CountrySummary): void {
    this.churchesDialog().open(country);
  }

  /** Asks for confirmation, or shows the churches that keep the country from being deleted. */
  protected askToDelete(country: CountrySummary): void {
    if (country.churchCount > 0) {
      this.showChurches(country);
      return;
    }
    this.countryToDelete.set(country);
    this.deleteError.set(null);
    this.confirmDialog().open();
  }

  /** Deletes the confirmed country; on failure the confirmation stays open with the reason. */
  protected async delete(): Promise<void> {
    const country = this.countryToDelete();
    if (!country) {
      return;
    }

    this.isDeleting.set(true);
    this.deleteError.set(null);
    try {
      await firstValueFrom(this.countryService.delete(country.code), { defaultValue: undefined });
      this.confirmDialog().close();
      // The row and its button disappear, so the keyboard focus needs another place
      this.title().nativeElement.focus();
      this.notifications.success(`${country.name} was deleted.`); // TODO: i18n
    } catch (error) {
      if (error instanceof AppError) {
        // The confirmation shows the error itself: the global handler must not notify again
        error.markAsHandled();
      }
      this.deleteError.set(this.errorMessage(error));
      // The list was out of date if someone added a church or deleted the country meanwhile
      this.countries.reload();
    } finally {
      this.isDeleting.set(false);
    }
  }

  /** Why the delete failed, in words for the confirmation. */
  private errorMessage(error: unknown): string {
    // TODO: i18n
    if (error instanceof AppError) {
      switch (error.code) {
        case 'COUNTRY_IN_USE':
          return "It can't be deleted: a church or an event uses this country, perhaps in the trash.";
        case 'RESOURCE_NOT_FOUND':
          return 'Someone has already deleted this country.';
      }
    }
    return "That didn't work. Check your connection and try again.";
  }
}
