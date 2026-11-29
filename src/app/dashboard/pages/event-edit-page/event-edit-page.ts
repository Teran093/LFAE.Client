import { Component, computed, ErrorHandler, inject, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  applyEach,
  FieldTree,
  form,
  FormField,
  FormRoot,
  maxLength,
  required,
  validate,
} from '@angular/forms/signals';
import { firstValueFrom, map } from 'rxjs';
import { Button } from '../../../shared/components/button/button';
import { Checkbox } from '../../../shared/components/checkbox/checkbox';
import { Select } from '../../../shared/components/select/select';
import { SelectOption } from '../../../shared/components/select-option/select-option';
import { EventAdminService } from '../../../core/services/event-admin.service';
import { NotificationService } from '../../../core/services/notification.service';
import { LanguageService } from '../../../shared/services/language.service';
import { CountryService } from '../../../shared/services/country.service';
import { AppError } from '../../../core/errors/app-error';
import { AdminEvent, AdminEventSave } from '../../../core/models/admin-event';
import { Language } from '../../../shared/models/language.model';
import { toDateTimeInput } from '../../../shared/utils/local-date-time';

/** Texts of one language in the form. An empty name means "no translation". */
interface TranslationForm {
  code: string;
  name: string;
  description: string;
}

/** Form model: every field is a string, as the inputs need. Empty strings become null on save. */
interface EventForm {
  /** "2027-07-10T20:00", wall-clock time in `timeZone`. */
  startDate: string;
  endDate: string;
  timeZone: string;
  active: boolean;
  countryCode: string;
  city: string;
  address: string;
  /** One entry per site language, the default one first. */
  translations: TranslationForm[];
}

// TODO: i18n (labels)
/** Time zones of the countries where the ministry has churches. */
const TIME_ZONES: readonly { id: string; label: string }[] = [
  { id: 'Europe/Lisbon', label: 'Portugal (mainland)' },
  { id: 'Atlantic/Madeira', label: 'Portugal (Madeira)' },
  { id: 'Atlantic/Azores', label: 'Portugal (Azores)' },
  { id: 'Europe/Madrid', label: 'Spain (mainland)' },
  { id: 'Atlantic/Canary', label: 'Spain (Canary Islands)' },
  { id: 'Europe/Berlin', label: 'Germany' },
  { id: 'Europe/Paris', label: 'France' },
  { id: 'Europe/Rome', label: 'Italy' },
  { id: 'Europe/London', label: 'United Kingdom' },
  { id: 'UTC', label: 'UTC' },
];

/** Dashboard form to create an event (`/dashboard/events/new`) or edit one (`/dashboard/events/:id`). */
@Component({
  imports: [RouterLink, FormField, FormRoot, Button, Checkbox, Select, SelectOption],
  selector: 'app-event-edit-page',
  styleUrl: './event-edit-page.css',
  templateUrl: './event-edit-page.html',
})
export class EventEditPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly eventAdmin = inject(EventAdminService);
  private readonly notifier = inject(NotificationService);
  private readonly errorHandler = inject(ErrorHandler);
  private readonly languageResource = inject(LanguageService).languages;

  /** Undefined on `/dashboard/events/new`. */
  protected readonly eventId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('id') ?? undefined)),
    { initialValue: this.route.snapshot.paramMap.get('id') ?? undefined },
  );
  protected readonly isNew = computed(() => !this.eventId());
  protected readonly event = this.eventAdmin.eventResource(() => this.eventId());
  protected readonly countries = inject(CountryService).countries;

  /** Every site language (active or not, so translations can be prepared), the default first. */
  protected readonly languages = computed(() =>
    [...(this.languageResource.hasValue() ? this.languageResource.value() : [])].sort(
      (a, b) => Number(b.isDefault) - Number(a.isDefault),
    ),
  );
  protected readonly defaultCode = computed(() => this.languages().find((l) => l.isDefault)?.code);

  /** Rebuilt when the event or the languages finish loading. */
  protected readonly model = linkedSignal<EventForm>(() =>
    toForm(this.event.hasValue() ? this.event.value() : undefined, this.languages()),
  );

  protected readonly eventForm = form(
    this.model,
    (path) => {
      required(path.startDate, { message: 'Enter when the event starts.' });
      required(path.timeZone, { message: 'Choose the time zone of the event.' });
      validate(path.endDate, ({ value, valueOf }) =>
        value() && value() < valueOf(path.startDate)
          ? { kind: 'endBeforeStart', message: 'The end must be after the start.' }
          : undefined,
      );
      maxLength(path.city, 100, { message: 'Use 100 characters at most.' });
      maxLength(path.address, 255, { message: 'Use 255 characters at most.' });
      applyEach(path.translations, (translation) => {
        // The default language is required; the others only once they have any text
        required(translation.name, {
          when: ({ valueOf }) =>
            valueOf(translation.code) === this.defaultCode() ||
            valueOf(translation.description).trim() !== '',
          message: 'Enter the name of the event in this language.',
        });
        maxLength(translation.name, 255, { message: 'Use 255 characters at most.' });
        maxLength(translation.description, 5000, { message: 'Use 5000 characters at most.' });
      });
    },
    {
      submission: {
        action: () => this.save(),
        onInvalid: () => this.showInvalidSummary.set(true),
      },
    },
  );

  /** Adds the event's own zone when it isn't one of the usual ones. */
  protected readonly timeZones = computed(() => {
    const current = this.model().timeZone;
    return !current || TIME_ZONES.some((zone) => zone.id === current)
      ? TIME_ZONES
      : [...TIME_ZONES, { id: current, label: current }];
  });

  protected readonly showInvalidSummary = signal(false);
  protected readonly saveError = signal<string | undefined>(undefined);

  /** The first error of a field, once the user has left it (or tried to save). */
  protected errorOf(field: FieldTree<unknown>): string | undefined {
    const state = field();
    return state.touched() && state.invalid() ? state.errors()[0]?.message : undefined;
  }

  private async save(): Promise<undefined> {
    this.showInvalidSummary.set(false);
    this.saveError.set(undefined);
    const id = this.eventId();
    const body = toSave(this.model());
    try {
      await firstValueFrom(id ? this.eventAdmin.update(id, body) : this.eventAdmin.create(body));
      await this.router.navigate(['/dashboard/events']);
    } catch (error: unknown) {
      if (error instanceof AppError) {
        // Shown in the page, so the global handler must not notify it again
        this.saveError.set(this.notifier.messageForCode(error.code, error.message));
        error.markAsHandled();
      } else {
        this.errorHandler.handleError(error);
      }
    }
    return undefined;
  }
}

function toForm(event: AdminEvent | undefined, languages: Language[]): EventForm {
  return {
    startDate: toDateTimeInput(event?.startDate),
    endDate: toDateTimeInput(event?.endDate),
    timeZone: event?.timeZone ?? browserTimeZone(),
    active: event?.active ?? false,
    countryCode: event?.countryCode ?? '',
    city: event?.city ?? '',
    address: event?.address ?? '',
    translations: languages.map((language) => ({
      code: language.code,
      name: event?.translations[language.code]?.name ?? '',
      description: event?.translations[language.code]?.description ?? '',
    })),
  };
}

function toSave(model: EventForm): AdminEventSave {
  const translations = model.translations
    .filter((translation) => translation.name.trim() !== '')
    .map((translation) => [
      translation.code,
      { name: translation.name.trim(), description: translation.description.trim() || null },
    ]);
  return {
    startDate: model.startDate,
    endDate: model.endDate || null,
    timeZone: model.timeZone,
    active: model.active,
    countryCode: model.countryCode || null,
    city: model.city.trim() || null,
    address: model.address.trim() || null,
    translations: Object.fromEntries(translations),
  };
}

/** New events start in the organizer's zone when it's one of the usual ones. */
function browserTimeZone(): string {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return TIME_ZONES.some((z) => z.id === zone) ? zone : 'Europe/Lisbon';
}
