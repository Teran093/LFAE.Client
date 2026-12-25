import { CdkScrollable } from '@angular/cdk/scrolling';
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import {
  applyEach,
  form,
  FormField,
  maxLength,
  required,
  submit,
  TreeValidationResult,
  validate,
} from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import {
  CountrySummary,
  CountryTranslation,
  CreateCountryRequest,
} from '../../../core/models/country';
import { CountryService } from '../../../core/services/country.service';
import { LanguageService } from '../../../core/services/language.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Button } from '../../../shared/components/button/button';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { countryNamesIn } from '../../../shared/utils/country-names';
import { Combobox, ComboboxOption } from '../combobox/combobox';

/**
 * Adds a country or edits its names, in a native modal <dialog>. When adding, choosing the country
 * fills in its name in every active language, as the browser knows it, for the owner to check.
 */
@Component({
  imports: [Button, CdkScrollable, Combobox, FormField, IconDirective],
  selector: 'app-country-form-dialog',
  templateUrl: './country-form-dialog.html',
  // Out of the page's flow: the dialog opens in the top layer, and the host would add a gap
  host: { class: 'absolute' },
})
export class CountryFormDialog {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly injector = inject(Injector);
  private readonly countryService = inject(CountryService);
  private readonly languageList = inject(LanguageService).languages;
  private readonly notifications = inject(NotificationService);
  /** The names have one item per language shown, so the form has as many fields as languages. */
  private readonly model = signal<CreateCountryRequest>({ code: '', translations: [] });

  /** The country being edited, as the list has it; null when adding. */
  protected readonly editing = signal<CountrySummary | null>(null);
  /** A failure that belongs to no field (network, server error), shown above the buttons. */
  protected readonly formError = signal<string | null>(null);
  /** When editing, the languages without a saved name, whose field starts with a suggestion. */
  protected readonly suggested = signal<ReadonlySet<string>>(new Set());

  /** Turns true the first time the dialog opens to add: only then are the codes requested. */
  private readonly codesNeeded = signal(false);
  protected readonly codes = this.countryService.availableCodesResource(this.codesNeeded);

  /** Every language, the website's default first. */
  private readonly languages = computed(() => {
    const languages = this.languageList.hasValue() ? this.languageList.value() : [];
    return [...languages].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  });
  protected readonly defaultLanguage = computed(() => this.languages().find((l) => l.isDefault));

  /** For each language, the function that names countries in it. */
  private readonly namesByLanguage = computed(
    () => new Map(this.languages().map(({ code }) => [code, countryNamesIn(code)])),
  );

  /** The countries that can be added, found by their name in any active language or their code. */
  protected readonly countryOptions = computed(() => {
    const defaultCode = this.defaultLanguage()?.code;
    if (!this.codes.hasValue() || !defaultCode) {
      return [];
    }
    const activeLanguages = this.languages().filter((language) => language.active);
    const options: ComboboxOption[] = [];
    for (const code of this.codes.value()) {
      const otherNames = activeLanguages.map((language) => this.suggestName(code, language.code));
      options.push({
        value: code,
        label: this.suggestName(code, defaultCode) || code,
        // Without the empty names
        keywords: [code, ...otherNames].filter(Boolean),
      });
    }
    return options.sort((a, b) => a.label.localeCompare(b.label, defaultCode));
  });

  // TODO: i18n (messages). The length limit is the one in LFAE.Api's CountryTranslationRequest
  protected readonly countryForm = form(this.model, (path) => {
    required(path.code, { message: 'Choose a country.' });
    // applyEach: the same rules for every item, however many languages there are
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

  /**
   * Opens empty to add a country, or with `country`'s names to edit them.
   * Only called from a click, so it never runs on the server.
   */
  public open(country?: CountrySummary): void {
    this.editing.set(country ?? null);
    this.formError.set(null);
    this.suggested.set(new Set());

    if (country) {
      this.countryForm().reset({ code: country.code, translations: this.namesToEdit(country) });
    } else {
      this.countryForm().reset({ code: '', translations: [] });
      this.requestCodes();
    }

    this.dialog().nativeElement.showModal();
    // The fields depend on what was just set, so they only exist after the next render
    afterNextRender(
      () => this.dialog().nativeElement.querySelector<HTMLInputElement>('form input')?.focus(),
      { injector: this.injector },
    );
  }

  public close(): void {
    this.dialog().nativeElement.close();
  }

  /** The country's name fields once it is chosen: one per active language, already filled in. */
  protected fillNames(code: string): void {
    const translations: CountryTranslation[] = [];
    for (const language of this.languages()) {
      if (language.active) {
        translations.push({
          languageCode: language.code,
          name: this.suggestName(code, language.code),
        });
      }
    }
    this.model.update((model) => ({ ...model, translations }));
  }

  protected languageName(code: string): string {
    return this.languages().find((language) => language.code === code)?.name ?? code;
  }

  /** Adds or saves the country; errors the API finds go next to their field or above the buttons. */
  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.formError.set(null);
    const country = this.editing();
    await submit(this.countryForm, async () => {
      try {
        if (country) {
          await this.saveNames(country);
        } else {
          await this.addCountry();
        }
        return undefined;
      } catch (error) {
        return this.saveError(error);
      }
    });
  }

  /** The first time, turning the signal on sends the request; later, codes may have been used. */
  private requestCodes(): void {
    if (this.codesNeeded()) {
      this.codes.reload();
    } else {
      this.codesNeeded.set(true);
    }
  }

  /** "" when the browser has no name for it. */
  private suggestName(countryCode: string, languageCode: string): string {
    return this.namesByLanguage().get(languageCode)?.(countryCode) ?? '';
  }

  /**
   * The names to edit: every active language, with a suggestion where none is saved, and the
   * inactive ones with a name. Saving replaces all the names, so one left out would be deleted.
   */
  private namesToEdit(country: CountrySummary): CountryTranslation[] {
    const saved = new Map(country.translations.map((t) => [t.languageCode, t.name]));
    const names: CountryTranslation[] = [];
    const suggested = new Set<string>();
    for (const { code, active } of this.languages()) {
      const savedName = saved.get(code);
      if (savedName !== undefined) {
        names.push({ languageCode: code, name: savedName });
      } else if (active) {
        const suggestion = this.suggestName(country.code, code);
        names.push({ languageCode: code, name: suggestion });
        if (suggestion) {
          suggested.add(code);
        }
      }
    }
    this.suggested.set(suggested);
    return names;
  }

  /** The names as the API stores them: trimmed, and without the languages left empty. */
  private filledNames(): CountryTranslation[] {
    return this.model()
      .translations.map(({ languageCode, name }) => ({ languageCode, name: name.trim() }))
      .filter(({ name }) => name !== '');
  }

  /** Sends the new country; once the API accepts it, says so and closes. */
  private async addCountry(): Promise<void> {
    const translations = this.filledNames();
    await firstValueFrom(this.countryService.create({ code: this.model().code, translations }));
    // The default language comes first, and its name is required. TODO: i18n
    this.notifications.success(`${translations[0].name} was added.`);
    this.close();
  }

  /** Sends all the names, if any changed; once the API accepts them, says so and closes. */
  private async saveNames(country: CountrySummary): Promise<void> {
    const translations = this.filledNames();
    if (this.hasSameNames(country, translations)) {
      // No request and no message: just close
      this.close();
      return;
    }
    await firstValueFrom(this.countryService.update(country.code, { translations }));
    // TODO: i18n
    this.notifications.success(`${translations[0].name}'s names were saved.`);
    this.close();
  }

  private hasSameNames(country: CountrySummary, names: CountryTranslation[]): boolean {
    const saved = new Map(country.translations.map((t) => [t.languageCode, t.name]));
    return (
      saved.size === names.length &&
      names.every(({ languageCode, name }) => saved.get(languageCode) === name)
    );
  }

  /** Puts a failed save next to the field it is about, otherwise above the buttons. */
  private saveError(error: unknown): TreeValidationResult {
    if (error instanceof AppError) {
      // The form shows the error itself: the global handler must not notify again
      error.markAsHandled();
      // TODO: i18n
      switch (error.code) {
        case 'COUNTRY_EXISTS':
          this.countryService.countries.reload();
          return {
            fieldTree: this.countryForm.code,
            kind: 'server',
            message: 'Someone has already added this country.',
          };
        case 'UNKNOWN_COUNTRY_CODE':
          return {
            fieldTree: this.countryForm.code,
            kind: 'server',
            message: "This country can't be added. Choose another one.",
          };
        case 'COUNTRY_NAME_TAKEN':
          return this.nameTakenError();
        case 'COUNTRY_NAME_REQUIRED':
          // The form already asks for that name, so the default language changed meanwhile
          this.formError.set(
            "The website's default language has changed. Reload the page and try again.",
          );
          return undefined;
        case 'RESOURCE_NOT_FOUND':
          this.countryService.countries.reload();
          this.formError.set('Someone has deleted this country.');
          return undefined;
      }
    }
    // TODO: i18n
    this.formError.set(
      this.editing()
        ? "The names couldn't be saved. Check your connection and try again."
        : "The country couldn't be added. Check your connection and try again.",
    );
    return undefined;
  }

  /** The API doesn't say which name is taken: look for it in the list of countries. */
  private nameTakenError(): TreeValidationResult {
    const { code } = this.model();
    const countries = this.countryService.countries;
    const others = countries.hasValue() ? countries.value().filter((c) => c.code !== code) : [];
    const taken = new Set<string>();
    for (const { languageCode, name } of others.flatMap((c) => c.translations)) {
      taken.add(`${languageCode} ${name.toLowerCase()}`);
    }

    const errors = [];
    for (const field of this.countryForm.translations) {
      const { languageCode, name } = field().value();
      if (taken.has(`${languageCode} ${name.trim().toLowerCase()}`)) {
        errors.push({
          fieldTree: field.name,
          kind: 'server',
          message: 'Another country already has this name.', // TODO: i18n
        });
      }
    }
    if (errors.length === 0) {
      // Another owner has just added it, so the list here doesn't have it yet
      countries.reload();
      this.formError.set('Another country already has one of these names.'); // TODO: i18n
    }
    return errors;
  }
}
