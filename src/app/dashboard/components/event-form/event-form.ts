import {
  Component,
  computed,
  effect,
  inject,
  input,
  OnInit,
  output,
  signal,
  untracked,
} from '@angular/core';
import {
  applyEach,
  applyWhen,
  form,
  FormField,
  maxLength,
  pattern,
  required,
  submit,
  TreeValidationResult,
  validate,
} from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { CountrySummary } from '../../../core/models/country';
import { DashboardChurchSummary } from '../../../core/models/dashboard-church';
import { DashboardEvent, EventSlugSource } from '../../../core/models/dashboard-event';
import { RegistrationStatus } from '../../../core/models/event';
import { Language } from '../../../core/models/language';
import { CountryService } from '../../../core/services/country.service';
import { DashboardChurchService } from '../../../core/services/dashboard-church.service';
import { DashboardEventService } from '../../../core/services/dashboard-event.service';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { parseCoordinates } from '../../../shared/utils/coordinates';
import { isEventOver } from '../../../shared/utils/events';
import { notBlank } from '../../../shared/utils/form-validators';
import { DateField } from '../date-field/date-field';
import { FieldMessage } from '../field-message/field-message';
import { RadioGroup, RadioOption } from '../radio-group/radio-group';
import { TextField } from '../text-field/text-field';
import { TimeField } from '../time-field/time-field';
import { EventFormModel, toFormModel, toRequest } from './event-form-model';

/**
 * Adds an event or edits it, except for publishing it. Its button is outside, in the page's header.
 * It fills the fields when it is created and after saving, so a list that reloads meanwhile never
 * erases what the person typed.
 */
@Component({
  imports: [DateField, FieldMessage, FormField, IconDirective, RadioGroup, TextField, TimeField],
  selector: 'app-event-form',
  templateUrl: './event-form.html',
  host: { class: 'block' },
})
export class EventForm implements OnInit {
  private readonly eventService = inject(DashboardEventService);
  private readonly churchList = inject(DashboardChurchService).churches;
  private readonly countryList = inject(CountryService).countries;

  /** The event to edit; null to add one. */
  public readonly event = input.required<DashboardEvent | null>();
  public readonly languages = input.required<Language[]>();
  public readonly countries = input.required<CountrySummary[]>();
  public readonly churches = input.required<DashboardChurchSummary[]>();
  /** Whether the page has something else to save, like the cover. Called when saving. */
  public readonly hasOtherChanges = input.required<() => boolean>();
  /** The person asked to save: what the page said about the last time is out of date. */
  public readonly saving = output<void>();
  /** Nothing is different, so nothing was sent. */
  public readonly unchanged = output<void>();
  /** The event as the API saved it. */
  public readonly saved = output<DashboardEvent>();
  /** Why it couldn't be saved, when that belongs to no field (network, server error). */
  public readonly failed = output<string>();

  // TODO: i18n
  protected readonly places: RadioOption<EventFormModel['where']>[] = [
    { value: 'church', label: 'At one of our churches' },
    { value: 'other', label: 'Somewhere else' },
  ];
  // TODO: i18n
  protected readonly registrations: RadioOption<RegistrationStatus>[] = [
    { value: 'not_needed', label: 'Not needed' },
    { value: 'coming_soon', label: 'Coming soon' },
    { value: 'open', label: 'Open' },
    { value: 'closed', label: 'Closed' },
  ];

  protected readonly defaultLanguage = computed(() => this.languages().find((l) => l.isDefault));

  private readonly model = signal<EventFormModel>(toFormModel(null, []));
  /** The fields as they were at the start, as text, to know whether something is different. */
  private readonly startedWith = signal('');
  /** The event's version in the fields: `event` may arrive again, newer, without filling them. */
  private version: number | null = null;

  // TODO: i18n (messages). The limits are those in LFAE.Api's EventRequest
  protected readonly eventForm = form(this.model, (path) => {
    required(path.startDate, { message: 'Enter the day.' });
    validate(path.endDate, ({ value, valueOf }) =>
      value() && value() < valueOf(path.startDate)
        ? { kind: 'order', message: 'The last day comes before the first one.' }
        : undefined,
    );
    validate(path.endTime, ({ value, valueOf }) => {
      const start = valueOf(path.startTime);
      if (!value()) {
        return undefined;
      }
      if (!start) {
        return { kind: 'order', message: 'Enter the start time too.' };
      }
      const lastDay = valueOf(path.endDate);
      const isOneDay = !lastDay || lastDay === valueOf(path.startDate);
      return isOneDay && value() <= start
        ? {
            kind: 'order',
            message:
              'Enter a time after the start. If it ends after midnight, fill in the last day.',
          }
        : undefined;
    });
    applyWhen(
      path,
      ({ value }) => value().where === 'church',
      (event) => required(event.churchId, { message: 'Choose a church.' }),
    );
    applyWhen(
      path,
      ({ value }) => value().where === 'other',
      (event) => {
        maxLength(event.venue, 150, { message: 'Use 150 characters or fewer.' });
        required(event.countryCode, { message: 'Choose a country.' });
        required(event.city, { message: 'Enter the city.' });
        notBlank(event.city, 'Enter the city.');
        maxLength(event.city, 100, { message: 'Use 100 characters or fewer.' });
        maxLength(event.address, 255, { message: 'Use 255 characters or fewer.' });
        validate(event.coordinates, ({ value }) =>
          value().trim() && !parseCoordinates(value())
            ? {
                kind: 'coordinates',
                message: 'Enter two numbers with a comma between them, like 38.7223, -9.1393.',
              }
            : undefined,
        );
        applyEach(event.translations, (item) =>
          maxLength(item.city, 100, { message: 'Use 100 characters or fewer.' }),
        );
      },
    );
    applyWhen(
      path,
      ({ value }) => value().registration === 'open',
      (event) => {
        required(event.registrationUrl, { message: 'Enter the address of the form.' });
        notBlank(event.registrationUrl, 'Enter the address of the form.');
      },
    );
    applyWhen(
      path,
      ({ value }) => value().registration !== 'not_needed',
      (event) => {
        maxLength(event.registrationUrl, 500, { message: 'Use 500 characters or fewer.' });
        pattern(event.registrationUrl, /^\s*(https:\/\/\S+\s*)?$/, {
          message: 'Copy the whole address, starting with https://',
        });
      },
    );
    applyEach(path.translations, (item) => {
      maxLength(item.title, 150, { message: 'Use 150 characters or fewer.' });
      maxLength(item.summary, 300, { message: 'Use 300 characters or fewer.' });
      maxLength(item.description, 4000, { message: 'Use 4,000 characters or fewer.' });
      required(item.title, {
        when: ({ valueOf }) => valueOf(item.languageCode) === this.defaultLanguage()?.code,
        message: () => this.titleMessage(),
      });
      validate(item.title, ({ value, valueOf }) =>
        value() && !value().trim() && valueOf(item.languageCode) === this.defaultLanguage()?.code
          ? { kind: 'required', message: this.titleMessage() }
          : undefined,
      );
    });
    required(path.slug, { message: 'Enter the web address.' });
    maxLength(path.slug, 100, { message: 'Use 100 characters or fewer.' });
    pattern(path.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, {
      message: 'Use only lowercase letters without accents, numbers and hyphens between words.',
    });
  });

  /** True while the event is sent. */
  public readonly isSaving = computed(() => this.eventForm().submitting());

  /** The churches to choose from. A past event keeps its church even once that is in the trash. */
  protected readonly churchOptions = computed(() => {
    const options = this.churches().map(({ id, name, city }) => ({
      id,
      // "Church in Madrid" already says the city
      label: name.includes(city) ? name : `${name}, ${city}`,
    }));
    const chosen = this.model().churchId;
    if (chosen && !options.some((option) => option.id === chosen)) {
      options.unshift({ id: chosen, label: 'A church in the trash' }); // TODO: i18n
    }
    return options;
  });

  protected readonly isOver = computed(() => {
    const { startDate, endDate } = this.model();
    return startDate !== '' && isEventOver({ startDate, endDate: endDate || null });
  });

  /** The default language's title once the person leaves its box, not letter by letter. */
  private readonly typedTitle = signal('');
  private readonly year = computed(() => Number(this.model().startDate.slice(0, 4)) || null);
  /** What to suggest a web address from. A saved event keeps its own. */
  private readonly slugSource = computed<EventSlugSource | undefined>(() => {
    const title = this.typedTitle();
    return title && !this.event() ? { title, year: this.year() } : undefined;
  });
  private readonly suggestion = this.eventService.slugSuggestionResource(this.slugSource);
  /** True once the person writes the web address: a suggestion must not replace it. */
  private isSlugTyped = false;

  constructor() {
    effect(() => {
      const slug = this.suggestion.hasValue() ? this.suggestion.value()?.slug : null;
      if (slug && !this.isSlugTyped) {
        untracked(() => this.eventForm.slug().value.set(slug));
      }
    });
  }

  public ngOnInit(): void {
    this.startFrom(this.event());
  }

  /** Whether something is different from the start. Undoing a change by hand counts as no change. */
  public hasChanges(): boolean {
    return JSON.stringify(this.model()) !== this.startedWith();
  }

  protected languageName(code: string): string {
    return this.languages().find((language) => language.code === code)?.name ?? code;
  }

  protected onTitleTyped(): void {
    // The default language comes first
    this.typedTitle.set(this.model().translations[0]?.title.trim() ?? '');
  }

  /** Emptying the box lets the suggestions in again. */
  protected onSlugTyped(event: Event): void {
    this.isSlugTyped = (event.target as HTMLInputElement).value !== '';
  }

  /** Sends the whole event; errors the API finds go next to their field or to the page. */
  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.saving.emit();
    // An invalid form always goes on, to ask for what is missing: a box may have a text that can't
    // be read, which isn't a change
    const isUnchanged = !this.hasChanges() && !this.hasOtherChanges()();
    if (this.event() && isUnchanged && this.eventForm().valid()) {
      this.unchanged.emit();
      return;
    }
    await submit(this.eventForm, async () => {
      try {
        await this.send();
        return undefined;
      } catch (error) {
        return this.saveError(error);
      }
    });
    // The form is long: take the person to the first field to correct
    this.eventForm().errorSummary()[0]?.fieldTree().focusBoundControl();
  }

  private titleMessage(): string {
    return `Enter the title in ${this.defaultLanguage()?.name}.`; // TODO: i18n
  }

  /** Fills the fields; what differs from now on is a change. */
  private startFrom(event: DashboardEvent | null): void {
    const fresh = toFormModel(event, this.languages());
    // Signal Forms marks each item of a list to know which field it is. Copying the old item keeps
    // that mark: with new fields, the languages the person opened would close after saving
    const old = this.model().translations;
    fresh.translations = fresh.translations.map((texts) => ({
      ...old.find(({ languageCode }) => languageCode === texts.languageCode),
      ...texts,
    }));
    this.eventForm().reset(fresh);
    this.version = event?.version ?? null;
    this.startedWith.set(JSON.stringify(this.model()));
  }

  private async send(): Promise<void> {
    const event = this.event();
    const body = toRequest(this.model(), this.version);
    const answer = await firstValueFrom(
      event ? this.eventService.update(event.id, body) : this.eventService.create(body),
    );
    this.startFrom(answer);
    this.saved.emit(answer);
  }

  /** Puts a failed save next to the field it is about, otherwise hands it over to the page. */
  private saveError(error: unknown): TreeValidationResult {
    if (error instanceof AppError) {
      // The form shows the error itself: the global handler must not notify again
      error.markAsHandled();
      // TODO: i18n
      switch (error.code) {
        case 'EVENT_SLUG_TAKEN':
          return {
            fieldTree: this.eventForm.slug,
            kind: 'server',
            message: 'Another event already uses this address. Choose a different one.',
          };
        case 'EVENT_SLUG_IN_TRASH':
          return {
            fieldTree: this.eventForm.slug,
            kind: 'server',
            message:
              'An event in the trash uses this address. Choose a different one, or ask an owner to restore that event.',
          };
        case 'UNKNOWN_COUNTRY':
          this.countryList.reload();
          return {
            fieldTree: this.eventForm.countryCode,
            kind: 'server',
            message: 'This country is no longer in the list. Choose another one.',
          };
        case 'UNKNOWN_CHURCH':
        case 'EVENT_CHURCH_IN_TRASH':
          this.churchList.reload();
          return {
            fieldTree: this.eventForm.churchId,
            kind: 'server',
            message: 'This church is no longer on the website. Choose another one.',
          };
        case 'EVENT_TITLE_REQUIRED':
          // The form already asks for that title, so the default language changed meanwhile
          this.failed.emit(
            "The website's default language has changed. Reload the page and try again.",
          );
          return undefined;
        case 'EVENT_CHANGED':
          this.failed.emit(
            'This event has changed since you opened it, so nothing was saved. Copy what you typed and reload the page.',
          );
          return undefined;
        case 'RESOURCE_NOT_FOUND':
          this.failed.emit('Someone has moved this event to the trash.');
          return undefined;
      }
    }
    // TODO: i18n
    this.failed.emit("The event couldn't be saved. Check your connection and try again.");
    return undefined;
  }
}
