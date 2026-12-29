import { NgTemplateOutlet } from '@angular/common';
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
  form,
  FormField,
  maxLength,
  pattern,
  required,
  submit,
  TreeValidationResult,
  validate,
  validateTree,
} from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { CountrySummary } from '../../../core/models/country';
import { DashboardChurch, SlugSource } from '../../../core/models/dashboard-church';
import { Language } from '../../../core/models/language';
import { MeetingTypeDetail, MeetingTypeSummary } from '../../../core/models/meeting-type';
import { CountryService } from '../../../core/services/country.service';
import { DashboardChurchService } from '../../../core/services/dashboard-church.service';
import { MeetingTypeService } from '../../../core/services/meeting-type.service';
import { IconDirective } from '../../../shared/directives/icon.directive';
import { parseCoordinates } from '../../../shared/utils/coordinates';
import { notBlank } from '../../../shared/utils/form-validators';
import { ChurchContactSection } from '../church-contact/church-contact';
import { contactRules } from '../church-contact/church-contact-model';
import { ChurchMeetings } from '../church-meetings/church-meetings';
import { MeetingTypeFormDialog } from '../meeting-type-form-dialog/meeting-type-form-dialog';
import { ChurchFormModel, ChurchMeetingModel, toFormModel, toRequest } from './church-form-model';

/**
 * Adds a church or edits it, except for its photos. Its button is outside, in the page's header.
 * It fills the fields when it is created and after saving, so a list that reloads meanwhile never
 * erases what the person typed.
 */
@Component({
  imports: [
    ChurchContactSection,
    ChurchMeetings,
    FormField,
    IconDirective,
    MeetingTypeFormDialog,
    NgTemplateOutlet,
  ],
  selector: 'app-church-form',
  templateUrl: './church-form.html',
  host: { class: 'block' },
})
export class ChurchForm implements OnInit {
  private readonly churchService = inject(DashboardChurchService);
  private readonly countryService = inject(CountryService);
  private readonly meetingTypeList = inject(MeetingTypeService).meetingTypes;

  /** The church to edit; null to add one. */
  public readonly church = input.required<DashboardChurch | null>();
  public readonly languages = input.required<Language[]>();
  public readonly countries = input.required<CountrySummary[]>();
  public readonly meetingTypes = input.required<MeetingTypeSummary[]>();
  /** Whether the page has something else to save with it (the photos). */
  public readonly hasOtherChanges = input.required<() => boolean>();
  /** The person asked to save: what the page said about the last time is out of date. */
  public readonly saving = output<void>();
  /** Nothing is different, so nothing was sent. */
  public readonly unchanged = output<void>();
  /** The church as the API saved it. */
  public readonly saved = output<DashboardChurch>();
  /** Why it couldn't be saved, when that belongs to no field (network, server error). */
  public readonly failed = output<string>();

  protected readonly defaultLanguage = computed(() => this.languages().find((l) => l.isDefault));

  /** Types created from this form: they can be chosen before the list comes back with them. */
  private readonly createdTypes = signal<MeetingTypeSummary[]>([]);
  protected readonly types = computed(() => {
    const listed = new Set(this.meetingTypes().map((type) => type.id));
    const missing = this.createdTypes().filter((type) => !listed.has(type.id));
    return [...this.meetingTypes(), ...missing];
  });

  private readonly model = signal<ChurchFormModel>(toFormModel(null, []));
  /** The fields as they were at the start, as text, to know whether something is different. */
  private readonly startedWith = signal('');
  /** The church's version in the fields: `church` may arrive again, newer, without filling them. */
  private version: number | null = null;

  protected readonly chosenCountry = computed(() =>
    this.countries().find((country) => country.code === this.model().countryCode),
  );

  // TODO: i18n (messages). The limits are those in LFAE.Api's ChurchRequest
  protected readonly churchForm = form(this.model, (path) => {
    required(path.countryCode, { message: 'Choose a country.' });
    required(path.city, { message: 'Enter the city.' });
    notBlank(path.city, 'Enter the city.');
    maxLength(path.city, 100, { message: 'Use 100 characters or fewer.' });
    maxLength(path.address, 255, { message: 'Use 255 characters or fewer.' });
    validate(path.coordinates, ({ value }) =>
      value().trim() && !parseCoordinates(value())
        ? {
            kind: 'coordinates',
            message: 'Enter two numbers with a comma between them, like 38.7223, -9.1393.',
          }
        : undefined,
    );
    applyEach(path.meetings, (item) => {
      required(item.meetingTypeId, { message: 'Choose a type.' });
      validate(item.meetingTypeId, ({ value }) =>
        value() && !this.types().some((type) => type.id === value())
          ? { kind: 'unknownType', message: 'This type no longer exists. Choose another one.' }
          : undefined,
      );
      required(item.weekday, { message: 'Choose a day.' });
      required(item.startTime, { message: 'Choose a time.' });
    });
    validateTree(path.meetings, ({ value, fieldTree }) =>
      repeatedMeetings(value()).map((index) => ({
        fieldTree: fieldTree[index].meetingTypeId,
        kind: 'repeated',
        message: 'This meeting is already in the list. Change it or remove it.',
      })),
    );
    contactRules(path.contact, () => this.church()?.contact ?? null);
    applyEach(path.translations, (item) => {
      maxLength(item.name, 150, { message: 'Use 150 characters or fewer.' });
      maxLength(item.city, 100, { message: 'Use 100 characters or fewer.' });
      maxLength(item.description, 4000, { message: 'Use 4,000 characters or fewer.' });
      validate(item.name, ({ value, valueOf }) => {
        const language = this.defaultLanguage();
        const isDefault = valueOf(item.languageCode) === language?.code;
        if (isDefault && !value().trim()) {
          return { kind: 'required', message: `Enter the name in ${language?.name}.` };
        }
        return undefined;
      });
    });
    required(path.slug, { message: 'Enter the web address.' });
    maxLength(path.slug, 100, { message: 'Use 100 characters or fewer.' });
    pattern(path.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, {
      message: 'Use only lowercase letters without accents, numbers and hyphens between words.',
    });
  });

  /** True while the church is sent. */
  public readonly isSaving = computed(() => this.churchForm().submitting());

  /** What to suggest a web address from; undefined until there is something typed. */
  private readonly slugSource = signal<SlugSource | undefined>(undefined);
  private readonly suggestion = this.churchService.slugSuggestionResource(this.slugSource);
  /** True once the person writes the web address: a suggestion must not replace it. */
  private isSlugTyped = false;

  constructor() {
    effect(() => {
      const slug = this.suggestion.hasValue() ? this.suggestion.value()?.slug : null;
      if (slug && !this.isSlugTyped) {
        untracked(() => this.churchForm.slug().value.set(slug));
      }
    });
  }

  public ngOnInit(): void {
    this.startFrom(this.church());
  }

  /** Whether something is different from the start. Undoing a change by hand counts as no change. */
  public hasChanges(): boolean {
    return JSON.stringify(this.model()) !== this.startedWith();
  }

  protected languageName(code: string): string {
    return this.languages().find((language) => language.code === code)?.name ?? code;
  }

  /** Asks for a web address after leaving the city or the name. A saved church keeps its own. */
  protected suggestSlug(): void {
    if (this.church()) {
      return;
    }
    const { city, translations } = this.model();
    // The default language comes first
    this.slugSource.set({ city: city.trim(), name: translations[0]?.name.trim() ?? '' });
  }

  /** Emptying the box asks for suggestions again. */
  protected onSlugTyped(event: Event): void {
    this.isSlugTyped = (event.target as HTMLInputElement).value !== '';
  }

  /** Gives the new type to the first meeting without one, or starts a meeting with it. */
  protected useNewType(type: MeetingTypeDetail): void {
    // Its first name is the one in the default language
    const name = type.translations[0].name;
    this.createdTypes.update((types) => [...types, { id: type.id, name, churchCount: 0 }]);

    const meetings = this.model().meetings;
    const waiting = meetings.findIndex((meeting) => !meeting.meetingTypeId);
    if (waiting >= 0) {
      this.churchForm.meetings[waiting].meetingTypeId().value.set(type.id);
    } else {
      const added: ChurchMeetingModel = { meetingTypeId: type.id, weekday: '', startTime: '' };
      this.churchForm.meetings().value.set([...meetings, added]);
    }
  }

  /** Sends the whole church; errors the API finds go next to their field or to the page. */
  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.saving.emit();
    // An invalid form always goes on, to ask for what is missing: a box may have a text that can't
    // be read, which isn't a change
    const isUnchanged = !this.hasChanges() && !this.hasOtherChanges()();
    if (this.church() && isUnchanged && this.churchForm().valid()) {
      this.unchanged.emit();
      return;
    }
    await submit(this.churchForm, async () => {
      try {
        await this.send();
        return undefined;
      } catch (error) {
        return this.saveError(error);
      }
    });
    // The form is long: take the person to the first field to correct
    this.churchForm().errorSummary()[0]?.fieldTree().focusBoundControl();
  }

  /** Fills the fields; what differs from now on is a change. */
  private startFrom(church: DashboardChurch | null): void {
    this.churchForm().reset(toFormModel(church, this.languages()));
    this.version = church?.version ?? null;
    this.startedWith.set(JSON.stringify(this.model()));
  }

  private async send(): Promise<void> {
    const church = this.church();
    const body = toRequest(this.model(), church, this.version);
    const answer = await firstValueFrom(
      church ? this.churchService.update(church.id, body) : this.churchService.create(body),
    );
    // The page stays open while the photos are saved, and longer if one fails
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
        case 'CHURCH_SLUG_TAKEN':
          return {
            fieldTree: this.churchForm.slug,
            kind: 'server',
            message: 'Another church already uses this address. Choose a different one.',
          };
        case 'CHURCH_SLUG_IN_TRASH':
          return {
            fieldTree: this.churchForm.slug,
            kind: 'server',
            message:
              'A church in the trash uses this address. Choose a different one, or ask an owner to restore that church.',
          };
        case 'UNKNOWN_COUNTRY':
          this.countryService.countries.reload();
          return {
            fieldTree: this.churchForm.countryCode,
            kind: 'server',
            message: 'This country is no longer in the list. Choose another one.',
          };
        case 'CHURCH_NAME_REQUIRED':
          // The form already asks for that name, so the default language changed meanwhile
          this.failed.emit(
            "The website's default language has changed. Reload the page and try again.",
          );
          return undefined;
        case 'UNKNOWN_MEETING_TYPE':
          // Once the list comes back without it, the meeting's own field says so too
          this.meetingTypeList.reload();
          this.failed.emit('One of the meeting types no longer exists. Choose another one.');
          return undefined;
        case 'CHURCH_CHANGED':
          this.failed.emit(
            'This church has changed since you opened it, so nothing was saved. Copy what you typed and reload the page.',
          );
          return undefined;
        case 'CONTACT_CONSENT_REQUIRED':
          // The form asks for it when it's needed, so the saved contact is no longer the same
          this.failed.emit(
            'Someone else has changed this church meanwhile. Reload the page and try again.',
          );
          return undefined;
        case 'CONSENT_DATE_IN_FUTURE':
          return {
            fieldTree: this.churchForm.contact.givenAt,
            kind: 'server',
            message: "The day can't be in the future.",
          };
        case 'RESOURCE_NOT_FOUND':
          this.failed.emit('Someone has moved this church to the trash.');
          return undefined;
      }
    }
    // TODO: i18n
    this.failed.emit("The church couldn't be saved. Check your connection and try again.");
    return undefined;
  }
}

/** The places in the list of the meetings that repeat an earlier one: same type, day and time. */
function repeatedMeetings(meetings: ChurchMeetingModel[]): number[] {
  const seen = new Set<string>();
  const repeated: number[] = [];
  meetings.forEach(({ meetingTypeId, weekday, startTime }, index) => {
    const isComplete = meetingTypeId && weekday && startTime;
    const key = `${meetingTypeId} ${weekday} ${startTime}`;
    if (isComplete && seen.has(key)) {
      repeated.push(index);
    }
    seen.add(key);
  });
  return repeated;
}
