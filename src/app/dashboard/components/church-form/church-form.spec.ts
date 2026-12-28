import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { CountrySummary } from '../../../core/models/country';
import { DashboardChurch, SlugSource, SlugSuggestion } from '../../../core/models/dashboard-church';
import { Language } from '../../../core/models/language';
import { MeetingTypeDetail, MeetingTypeSummary } from '../../../core/models/meeting-type';
import { CountryService } from '../../../core/services/country.service';
import { DashboardChurchService } from '../../../core/services/dashboard-church.service';
import { MeetingTypeService } from '../../../core/services/meeting-type.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ChurchForm } from './church-form';

/** The API doesn't send the default first: the form has to. */
const LANGUAGES: Language[] = [
  { code: 'es', name: 'Spanish', active: true, isDefault: false },
  { code: 'en', name: 'English', active: true, isDefault: true },
  { code: 'fr', name: 'French', active: false, isDefault: false },
  { code: 'de', name: 'German', active: false, isDefault: false },
];
const COUNTRIES: CountrySummary[] = [
  { code: 'PT', name: 'Portugal', translations: [], churchCount: 1 },
  { code: 'ES', name: 'Spain', translations: [], churchCount: 1 },
];
const TYPES: MeetingTypeSummary[] = [
  { id: '7', name: 'Prayer', churchCount: 1 },
  { id: '8', name: 'Service', churchCount: 1 },
];
const LISBON: DashboardChurch = {
  id: '1',
  type: 'church',
  slug: 'lisbon',
  countryCode: 'PT',
  city: 'Lisboa',
  address: 'Rua Cruz da Carreira, 4B',
  latitude: 38.724395,
  longitude: -9.140555,
  translations: [
    { languageCode: 'en', name: 'Church in Lisbon', city: 'Lisbon', description: null },
    { languageCode: 'fr', name: null, city: 'Lisbonne', description: null },
  ],
  meetings: [
    { meetingTypeId: '7', weekday: 'wednesday', startTime: '19:30' },
    { meetingTypeId: '8', weekday: 'sunday', startTime: '10:00' },
  ],
  contact: {
    name: 'Ana',
    email: 'ana@example.com',
    phone: null,
    currentConsent: { givenAt: '2026-12-01', note: 'Paper', recordedAt: '2026-12-01T10:00:00Z' },
  },
  cover: null,
  gallery: [],
  createdAt: '2026-12-20T10:00:00Z',
  updatedAt: '2026-12-20T10:00:00Z',
  version: 3,
};

/** The type dialog only loads a type to edit it. */
const NO_DETAIL = { hasValue: () => false, error: () => undefined };

describe('ChurchForm', () => {
  let fixture: ComponentFixture<ChurchForm>;
  let host: HTMLElement;
  let typedForSlug: () => SlugSource | undefined;
  let suggestion: ReturnType<typeof signal<SlugSuggestion | undefined>>;
  let create: ReturnType<typeof vi.fn>;
  let update: ReturnType<typeof vi.fn>;
  let reloadCountries: ReturnType<typeof vi.fn>;
  let meetingTypes: { reload: ReturnType<typeof vi.fn> };
  let createType: ReturnType<typeof vi.fn>;
  let saved: DashboardChurch[];
  let failures: string[];
  /** What the form told the page, in order. */
  let told: string[];

  beforeAll(() => {
    // jsdom has no showModal() or close(): just toggle the open attribute
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  async function setUp(church: DashboardChurch | null = null, types = TYPES): Promise<void> {
    meetingTypes = { reload: vi.fn() };
    createType = vi.fn();
    suggestion = signal<SlugSuggestion | undefined>(undefined);
    create = vi.fn();
    update = vi.fn();
    reloadCountries = vi.fn();
    saved = [];
    failures = [];
    told = [];
    const slugSuggestionResource = (typed: () => SlugSource | undefined) => {
      typedForSlug = typed;
      return { hasValue: () => suggestion() !== undefined, value: suggestion };
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: DashboardChurchService, useValue: { slugSuggestionResource, create, update } },
        { provide: CountryService, useValue: { countries: { reload: reloadCountries } } },
        {
          provide: MeetingTypeService,
          useValue: { meetingTypes, create: createType, detailResource: () => NO_DETAIL },
        },
        { provide: NotificationService, useValue: { success: vi.fn() } },
      ],
    });
    fixture = TestBed.createComponent(ChurchForm);
    fixture.componentRef.setInput('church', church);
    fixture.componentRef.setInput('languages', LANGUAGES);
    fixture.componentRef.setInput('countries', COUNTRIES);
    fixture.componentRef.setInput('meetingTypes', types);
    // So the tests can save without changing a field first
    fixture.componentRef.setInput('hasOtherChanges', () => true);
    fixture.componentInstance.saving.subscribe(() => told.push('saving'));
    fixture.componentInstance.unchanged.subscribe(() => told.push('unchanged'));
    fixture.componentInstance.saved.subscribe((answer) => saved.push(answer));
    fixture.componentInstance.failed.subscribe((message) => failures.push(message));
    host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    await fixture.whenStable();
  }

  type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

  function field(id: string): Field {
    return host.querySelector<Field>(`#church-${id}`)!;
  }

  function error(id: string): string | undefined {
    return host.querySelector(`#church-${id}-error`)?.textContent?.trim();
  }

  function formAlert(): string {
    return failures.at(-1) ?? '';
  }

  /** Types in a field and leaves it, as a person would. */
  async function fill(id: string, value: string): Promise<void> {
    field(id).value = value;
    field(id).dispatchEvent(new Event('input'));
    field(id).dispatchEvent(new Event('change'));
    field(id).dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  async function submitForm(): Promise<void> {
    host
      .querySelector('form[data-church]')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  /** The least a church needs. */
  async function fillRequired(): Promise<void> {
    await fill('country', 'ES');
    await fill('city', 'Gijón');
    await fill('name-en', 'Church in Gijón');
    await fill('slug', 'gijon');
  }

  describe('adding', () => {
    it('asks for what is missing in an empty form, instead of saying nothing changed', async () => {
      await setUp();
      fixture.componentRef.setInput('hasOtherChanges', () => false);
      await submitForm();
      expect(told).toEqual(['saving']);
      expect(error('city')).toBe('Enter the city.');
    });

    it('sends what is filled in, with the rest empty, and hands over the answer', async () => {
      const answer = new Subject<DashboardChurch>();
      await setUp();
      create.mockReturnValue(answer);
      await fillRequired();
      await fill('city-es', '  ');
      await submitForm();

      expect(create).toHaveBeenCalledWith({
        type: 'church',
        slug: 'gijon',
        countryCode: 'ES',
        city: 'Gijón',
        address: null,
        latitude: null,
        longitude: null,
        translations: [
          { languageCode: 'en', name: 'Church in Gijón', city: null, description: null },
        ],
        meetings: [],
        contact: null,
        version: null,
      });
      expect(fixture.componentInstance.isSaving()).toBe(true);

      answer.next(LISBON);
      answer.complete();
      await fixture.whenStable();
      expect(saved).toEqual([LISBON]);
      // The form finishes a moment after handing over the answer
      await new Promise((resolve) => setTimeout(resolve));
      expect(fixture.componentInstance.isSaving()).toBe(false);
    });

    it('goes on from what the API saved: it may stay open while the photos are saved', async () => {
      await setUp();
      create.mockReturnValue(of(LISBON));
      await fillRequired();
      expect(fixture.componentInstance.hasChanges()).toBe(true);
      await submitForm();
      expect(fixture.componentInstance.hasChanges()).toBe(false);
      expect(field('city').value).toBe('Lisboa');
    });

    it('sends the type, the address and the coordinates', async () => {
      await setUp();
      create.mockReturnValue(of(LISBON));
      await fillRequired();
      host.querySelector<HTMLInputElement>('input[value=mission_center]')!.click();
      await fill('address', ' Calle Mayor 1 ');
      await fill('coordinates', '43.5322, -5.6611');
      await submitForm();
      expect(create.mock.calls[0][0]).toMatchObject({
        type: 'mission_center',
        address: 'Calle Mayor 1',
        latitude: 43.5322,
        longitude: -5.6611,
      });
    });

    it('asks for what is missing, and goes to the first of them', async () => {
      await setUp();
      await submitForm();
      expect(error('country')).toBe('Choose a country.');
      expect(error('city')).toBe('Enter the city.');
      expect(error('name-en')).toBe('Enter the name in English.');
      expect(error('slug')).toBe('Enter the web address.');
      expect(error('name-es')).toBeUndefined();
      expect(document.activeElement).toBe(field('country'));
      expect(create).not.toHaveBeenCalled();
    });

    it.each([
      ['coordinates', '40.46'],
      ['slug', 'Gijón centro'],
      ['slug', 'gijon--centro'],
      ['city', '   '],
    ])('refuses %s "%s"', async (id, value) => {
      await setUp();
      await fillRequired();
      await fill(id, value);
      await submitForm();
      expect(error(id)).toBeDefined();
      expect(field(id).getAttribute('aria-invalid')).toBe('true');
      expect(create).not.toHaveBeenCalled();
    });

    it('offers a field per active language, the default first', async () => {
      await setUp();
      const names = [...host.querySelectorAll('[id^=church-name-]')].map((f) => f.id.slice(-2));
      expect(names).toEqual(['en', 'es']);
    });

    it('suggests the web address from the city and the name', async () => {
      await setUp();
      expect(typedForSlug()).toBeUndefined();
      await fill('city', 'Gijón');
      expect(typedForSlug()).toEqual({ city: 'Gijón', name: '' });
      suggestion.set({ slug: 'gijon' });
      await fixture.whenStable();
      expect(field('slug').value).toBe('gijon');

      await fill('name-en', 'Church in Gijón');
      expect(typedForSlug()).toEqual({ city: 'Gijón', name: 'Church in Gijón' });
    });

    it('never replaces a web address the person typed, unless they empty it', async () => {
      await setUp();
      await fill('slug', 'my-own');
      suggestion.set({ slug: 'gijon' });
      await fixture.whenStable();
      expect(field('slug').value).toBe('my-own');

      await fill('slug', '');
      suggestion.set({ slug: 'gijon-2' });
      await fixture.whenStable();
      expect(field('slug').value).toBe('gijon-2');
    });
  });

  describe('editing', () => {
    it('shows the church, with inactive languages that have texts', async () => {
      await setUp(LISBON);
      expect(field('country').value).toBe('PT');
      expect(field('city').value).toBe('Lisboa');
      expect(field('coordinates').value).toBe('38.724395, -9.140555');
      expect(field('name-en').value).toBe('Church in Lisbon');
      // French is inactive, but leaving it out would delete its texts. German has none
      expect(field('city-fr').value).toBe('Lisbonne');
      expect(field('name-de')).toBeNull();
    });

    it('sends back what did not change: a missing meeting or contact is deleted', async () => {
      await setUp(LISBON);
      update.mockReturnValue(of(LISBON));
      await fill('address', '');
      await submitForm();
      expect(update).toHaveBeenCalledWith('1', {
        type: 'church',
        slug: 'lisbon',
        countryCode: 'PT',
        city: 'Lisboa',
        address: null,
        latitude: 38.724395,
        longitude: -9.140555,
        translations: LISBON.translations,
        meetings: LISBON.meetings,
        contact: { name: 'Ana', email: 'ana@example.com', phone: null, newConsent: null },
        version: 3,
      });
    });

    it('sends nothing when nothing changed, and says so', async () => {
      await setUp(LISBON);
      fixture.componentRef.setInput('hasOtherChanges', () => false);
      await submitForm();
      expect(update).not.toHaveBeenCalled();
      // In this order: the page takes its last message away on "saving"
      expect(told).toEqual(['saving', 'unchanged']);

      update.mockReturnValue(of(LISBON));
      await fill('city', 'Porto');
      await submitForm();
      expect(update).toHaveBeenCalledOnce();
      expect(told).toEqual(['saving', 'unchanged', 'saving']);
    });

    it('sends the version it was filled with, not one that arrived later', async () => {
      await setUp(LISBON);
      update.mockReturnValue(of({ ...LISBON, version: 4 }));
      await fill('city', 'Porto');
      // The page loads the church again when its photos change, but the fields stay as they were:
      // sending the new version would hide that someone else has saved the texts
      fixture.componentRef.setInput('church', { ...LISBON, version: 8 });
      await submitForm();
      expect(update.mock.calls[0][1].version).toBe(3);

      // From here on it goes on from its own save
      await fill('city', 'Porto');
      await submitForm();
      expect(update.mock.calls[1][1].version).toBe(4);
    });

    it('never suggests another web address', async () => {
      await setUp(LISBON);
      await fill('city', 'Porto');
      expect(typedForSlug()).toBeUndefined();
    });
  });

  describe('meetings', () => {
    /** Each meeting as "type weekday time", by the values of its fields. */
    function meetings(): string[] {
      return [...host.querySelectorAll('[data-meeting]')].map((row) =>
        [...row.querySelectorAll<Field>('select, input')].map((f) => f.value).join(' '),
      );
    }

    function button(text: string, inside: ParentNode = host): HTMLButtonElement | undefined {
      return [...inside.querySelectorAll('button')].find((b) =>
        b.textContent!.replace(/\s+/g, ' ').trim().startsWith(text),
      );
    }

    async function press(text: string, inside: ParentNode = host): Promise<void> {
      button(text, inside)!.click();
      await fixture.whenStable();
    }

    function sentMeetings(): unknown {
      return update.mock.calls[0][1].meetings;
    }

    function typeDialog(): HTMLDialogElement {
      return host.querySelector('app-meeting-type-form-dialog dialog')!;
    }

    /** Adds the type "Youth" in the dialog. */
    async function addYouthType(): Promise<void> {
      const youth: MeetingTypeDetail = {
        id: '9',
        translations: [{ languageCode: 'en', name: 'Youth' }],
        usedBy: [],
      };
      createType.mockReturnValue(of(youth));
      await press('New meeting type');
      const name = typeDialog().querySelector<HTMLInputElement>('#meeting-type-name-en')!;
      name.value = 'Youth';
      name.dispatchEvent(new Event('input'));
      typeDialog()
        .querySelector('form')!
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await fixture.whenStable();
    }

    it('shows the meetings of the church', async () => {
      await setUp(LISBON);
      expect(meetings()).toEqual(['7 wednesday 19:30', '8 sunday 10:00']);
    });

    it('adds one, starting on its type, and sends it with the others', async () => {
      await setUp(LISBON);
      update.mockReturnValue(of(LISBON));
      await press('Add a meeting');
      expect(meetings()[2]).toBe('  ');
      expect(document.activeElement).toBe(field('meeting-2-type'));

      await fill('meeting-2-type', '8');
      await fill('meeting-2-weekday', 'saturday');
      await fill('meeting-2-time', '18:00');
      await submitForm();
      expect(sentMeetings()).toEqual([
        ...LISBON.meetings,
        { meetingTypeId: '8', weekday: 'saturday', startTime: '18:00' },
      ]);
    });

    it('offers a time every quarter of an hour, from the morning on', async () => {
      await setUp(LISBON);
      const values = [...field('meeting-0-time').querySelectorAll('option')].map((o) => o.value);
      expect(values.slice(0, 4)).toEqual(['', '06:00', '06:15', '06:30']);
      expect(values.at(-1)).toBe('05:45');
      expect(values).toHaveLength(1 + 24 * 4);
    });

    it('keeps a saved time that is not in the list', async () => {
      const [prayer] = LISBON.meetings;
      const meetings = [{ ...prayer, startTime: '19:10' }];
      await setUp({ ...LISBON, meetings });
      update.mockReturnValue(of(LISBON));
      expect(field('meeting-0-time').value).toBe('19:10');
      await submitForm();
      expect(sentMeetings()).toEqual(meetings);
    });

    it('removes one, and keeps the focus in the section', async () => {
      await setUp(LISBON);
      update.mockReturnValue(of(LISBON));
      await press('Remove meeting 1');
      expect(document.activeElement).toBe(host.querySelector('#church-meetings-title'));
      await submitForm();
      expect(sentMeetings()).toEqual([LISBON.meetings[1]]);
    });

    it('asks for the three parts of a meeting', async () => {
      await setUp(LISBON);
      await press('Add a meeting');
      await submitForm();
      expect(error('meeting-2-type')).toBe('Choose a type.');
      expect(error('meeting-2-weekday')).toBe('Choose a day.');
      expect(error('meeting-2-time')).toBe('Choose a time.');
      expect(update).not.toHaveBeenCalled();
    });

    it('refuses the same meeting twice, on the second one', async () => {
      await setUp(LISBON);
      await fill('meeting-1-type', '7');
      await fill('meeting-1-weekday', 'wednesday');
      await fill('meeting-1-time', '19:30');
      await submitForm();
      expect(error('meeting-1-type')).toContain('already in the list');
      expect(error('meeting-0-type')).toBeUndefined();
      expect(update).not.toHaveBeenCalled();
    });

    it('creates a type for the meeting that has none yet, without losing the form', async () => {
      await setUp(LISBON);
      await fill('city', 'Porto');
      await press('Add a meeting');
      await addYouthType();
      expect(createType).toHaveBeenCalledWith({
        translations: [{ languageCode: 'en', name: 'Youth' }],
      });
      expect(typeDialog().open).toBe(false);
      // The list hasn't been reloaded yet, and the new type can already be chosen
      expect(meetings()[2]).toBe('9  ');
      expect(field('city').value).toBe('Porto');
      expect(update).not.toHaveBeenCalled();
    });

    it('starts a meeting with the new type when none was waiting for it', async () => {
      await setUp(LISBON);
      await addYouthType();
      expect(meetings()).toHaveLength(3);
      expect(meetings()[2]).toBe('9  ');
    });

    it('asks for a type first when there are none', async () => {
      await setUp(null, []);
      expect(button('Add a meeting')).toBeUndefined();
      expect(button('New meeting type')).toBeDefined();
    });

    it('says where to create a type that is not in the list', async () => {
      await setUp(LISBON);
      const section = host.querySelector('app-church-meetings')!;
      expect(section.textContent).toContain("If the type you need isn't in the list");
    });

    it('asks for another type when the chosen one is gone', async () => {
      await setUp(LISBON);
      update.mockReturnValue(throwError(() => new AppError('Gone', 'UNKNOWN_MEETING_TYPE')));
      await submitForm();
      expect(meetingTypes.reload).toHaveBeenCalled();

      fixture.componentRef.setInput('meetingTypes', [TYPES[1]]);
      await fixture.whenStable();
      expect(error('meeting-0-type')).toContain('no longer exists');
      expect(error('meeting-1-type')).toBeUndefined();
    });
  });

  describe('contact', () => {
    /** With both ways to reach them. */
    const WITH_PHONE: DashboardChurch = {
      ...LISBON,
      contact: { ...LISBON.contact!, phone: '+351 912 345 678' },
    };

    function section(): HTMLElement {
      return host.querySelector('app-church-contact')!;
    }

    async function press(text: string): Promise<void> {
      [...section().querySelectorAll('button')]
        .find((b) => b.textContent!.trim() === text)!
        .click();
      await fixture.whenStable();
    }

    function sentContact(): unknown {
      return update.mock.calls[0][1].contact;
    }

    async function edit(church = LISBON): Promise<void> {
      await setUp(church);
      update.mockReturnValue(of(church));
    }

    async function answerAnotherPerson(answer: 'yes' | 'no'): Promise<void> {
      section().querySelector<HTMLInputElement>(`input[type=radio][value=${answer}]`)!.click();
      await fixture.whenStable();
    }

    it('adds one with its consent', async () => {
      await setUp();
      create.mockReturnValue(of(LISBON));
      await fillRequired();
      expect(field('contact-name')).toBeNull();
      await press('Add a contact');
      expect(document.activeElement).toBe(field('contact-name'));

      await fill('contact-name', ' Ana ');
      await fill('contact-email', 'Ana@Example.com');
      await fill('contact-given-at', '2026-12-01');
      await fill('contact-note', ' By email ');
      await submitForm();
      expect(create.mock.calls[0][0].contact).toEqual({
        name: 'Ana',
        email: 'ana@example.com',
        phone: null,
        newConsent: { givenAt: '2026-12-01', note: 'By email' },
      });
    });

    it("shows the phone prefix of the church's country", async () => {
      await setUp();
      await press('Add a contact');
      const hint = () => section().querySelector('#church-contact-phone-hint')!.textContent!.trim();
      expect(hint()).toBe('Start with + and the country code.');

      for (const [code, text] of [
        ['ES', 'Start with + and the country code (Spain: +34).'],
        ['PT', 'Start with + and the country code (Portugal: +351).'],
      ]) {
        const country = field('country') as unknown as HTMLSelectElement;
        country.value = code;
        country.dispatchEvent(new Event('change', { bubbles: true }));
        country.dispatchEvent(new Event('input', { bubbles: true }));
        await fixture.whenStable();
        expect(hint()).toBe(text);
      }
    });

    it('asks for the name, a way to reach them and the consent', async () => {
      await setUp();
      await fillRequired();
      await press('Add a contact');
      await submitForm();
      expect(error('contact-name')).toBe('Enter their name.');
      expect(error('contact-email')).toBe('Enter an email address or a phone number.');
      expect(error('contact-given-at')).toBe('Enter the day they agreed.');
      expect(error('contact-note')).toBe('Say how they agreed.');
      expect(create).not.toHaveBeenCalled();
    });

    it('is happy with only a phone', async () => {
      await setUp();
      await press('Add a contact');
      await fill('contact-phone', '+351 912 345 678');
      await submitForm();
      expect(error('contact-email')).toBeUndefined();
      expect(error('contact-phone')).toBeUndefined();
    });

    it.each([
      ['contact-email', 'ana'],
      ['contact-phone', 'call me'],
      ['contact-given-at', '2999-01-01'],
    ])('refuses %s "%s"', async (id, value) => {
      await setUp();
      await press('Add a contact');
      await fill(id, value);
      expect(error(id)).toBeDefined();
    });

    it('asks for nothing more while the contact stays the same', async () => {
      await edit();
      expect(field('contact-name').value).toBe('Ana');
      expect(section().textContent).toContain('1 December 2026');
      expect(section().textContent).toContain('Paper');
      expect(field('contact-given-at')).toBeNull();
      expect(section().querySelector('input[type=radio]')).toBeNull();
    });

    it.each([
      ['email', 'new@example.com'],
      ['phone', '+351 999 999 999'],
    ])('needs a new consent for a new %s', async (id, value) => {
      await edit(WITH_PHONE);
      await fill(`contact-${id}`, value);
      await submitForm();
      expect(error('contact-given-at')).toBeDefined();
      expect(update).not.toHaveBeenCalled();

      await fill('contact-given-at', '2026-12-02');
      await fill('contact-note', 'By phone');
      await submitForm();
      expect(sentContact()).toMatchObject({
        [id]: value,
        newConsent: { givenAt: '2026-12-02', note: 'By phone' },
      });
    });

    it.each([
      ['an email written differently', 'email', 'ANA@example.com'],
      ['a phone written differently', 'phone', '+351912345678'],
      ['no email', 'email', ''],
      ['no phone', 'phone', ''],
    ])('keeps the consent with %s', async (_, id, value) => {
      await edit(WITH_PHONE);
      await fill(`contact-${id}`, value);
      await submitForm();
      expect(sentContact()).toMatchObject({ newConsent: null });
    });

    it('keeps the consent when only the name is corrected', async () => {
      await edit();
      await fill('contact-name', 'Ana Silva');
      await submitForm();
      expect(error('contact-person')).toBe('Choose one of the two.');
      expect(update).not.toHaveBeenCalled();

      await answerAnotherPerson('no');
      await submitForm();
      expect(sentContact()).toEqual({
        name: 'Ana Silva',
        email: 'ana@example.com',
        phone: null,
        newConsent: null,
      });
    });

    it('needs a new consent when another person takes over', async () => {
      await edit();
      await fill('contact-name', 'Rui');
      await answerAnotherPerson('yes');
      await submitForm();
      expect(error('contact-note')).toBe('Say how they agreed.');
      expect(update).not.toHaveBeenCalled();
    });

    it('forgets the consent typed for a change that was undone', async () => {
      await edit();
      await fill('contact-email', 'new@example.com');
      await fill('contact-given-at', '2026-12-02');
      await fill('contact-note', 'By phone');
      await fill('contact-email', 'ana@example.com');
      await submitForm();
      expect(sentContact()).toMatchObject({ newConsent: null });
    });

    it('removes the contact when saving, and can be undone before', async () => {
      await edit();
      await press('Remove contact');
      expect(section().textContent).toContain('when you save');
      expect(document.activeElement).toBe(host.querySelector('#church-contact-title'));

      await press('Keep the contact');
      expect(field('contact-name').value).toBe('Ana');
      expect(document.activeElement).toBe(field('contact-name'));

      await press('Remove contact');
      await submitForm();
      expect(sentContact()).toBeNull();
    });

    it('drops a contact that was never saved', async () => {
      await setUp();
      await press('Add a contact');
      await fill('contact-name', 'Ana');
      await press('Remove contact');
      expect(section().textContent).not.toContain('when you save');
      await press('Add a contact');
      expect(field('contact-name').value).toBe('');
    });

    it('puts a day the API finds in the future under its field', async () => {
      await edit();
      await fill('contact-email', 'new@example.com');
      await fill('contact-given-at', '2026-12-02');
      await fill('contact-note', 'By phone');
      update.mockReturnValue(throwError(() => new AppError('Future', 'CONSENT_DATE_IN_FUTURE')));
      await submitForm();
      expect(error('contact-given-at')).toContain('future');
      expect(document.activeElement).toBe(field('contact-given-at'));
    });
  });

  describe('when the API refuses', () => {
    async function refuse(code: string): Promise<AppError> {
      const failure = new AppError('Refused', code);
      await setUp(LISBON);
      update.mockReturnValue(throwError(() => failure));
      await submitForm();
      return failure;
    }

    it.each([
      ['CHURCH_SLUG_TAKEN', 'Another church'],
      ['CHURCH_SLUG_IN_TRASH', 'in the trash'],
    ])('puts %s under the web address and goes there', async (code, message) => {
      const failure = await refuse(code);
      expect(error('slug')).toContain(message);
      expect(document.activeElement).toBe(field('slug'));
      expect(failure.isHandled).toBe(true);
      expect(saved).toEqual([]);
    });

    it('puts UNKNOWN_COUNTRY under the country and refreshes the list', async () => {
      await refuse('UNKNOWN_COUNTRY');
      expect(error('country')).toContain('no longer');
      expect(reloadCountries).toHaveBeenCalled();
    });

    it.each([
      ['CHURCH_NAME_REQUIRED', 'default language has changed'],
      ['CONTACT_CONSENT_REQUIRED', 'Someone else has changed'],
      ['CHURCH_CHANGED', 'has changed since you opened it'],
      ['UNKNOWN_MEETING_TYPE', 'meeting types no longer exists'],
      ['RESOURCE_NOT_FOUND', 'moved this church to the trash'],
      ['NETWORK_ERROR', "couldn't be saved"],
    ])('hands %s over to the page', async (code, message) => {
      const failure = await refuse(code);
      expect(formAlert()).toContain(message);
      expect(failure.isHandled).toBe(true);
      // What was typed stays
      expect(field('city').value).toBe('Lisboa');
    });
  });
});
