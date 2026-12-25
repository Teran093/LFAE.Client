import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { CountrySummary } from '../../../core/models/country';
import { DashboardChurch, SlugSource, SlugSuggestion } from '../../../core/models/dashboard-church';
import { Language } from '../../../core/models/language';
import { CountryService } from '../../../core/services/country.service';
import { DashboardChurchService } from '../../../core/services/dashboard-church.service';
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
  meetings: [{ meetingTypeId: '7', weekday: 'sunday', startTime: '10:00' }],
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
};

describe('ChurchForm', () => {
  let fixture: ComponentFixture<ChurchForm>;
  let host: HTMLElement;
  let typedForSlug: () => SlugSource | undefined;
  let suggestion: ReturnType<typeof signal<SlugSuggestion | undefined>>;
  let create: ReturnType<typeof vi.fn>;
  let update: ReturnType<typeof vi.fn>;
  let reloadCountries: ReturnType<typeof vi.fn>;
  let saved: DashboardChurch[];

  async function setUp(church: DashboardChurch | null = null): Promise<void> {
    suggestion = signal<SlugSuggestion | undefined>(undefined);
    create = vi.fn();
    update = vi.fn();
    reloadCountries = vi.fn();
    saved = [];
    const slugSuggestionResource = (typed: () => SlugSource | undefined) => {
      typedForSlug = typed;
      return { hasValue: () => suggestion() !== undefined, value: suggestion };
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: DashboardChurchService, useValue: { slugSuggestionResource, create, update } },
        { provide: CountryService, useValue: { countries: { reload: reloadCountries } } },
      ],
    });
    fixture = TestBed.createComponent(ChurchForm);
    fixture.componentRef.setInput('church', church);
    fixture.componentRef.setInput('languages', LANGUAGES);
    fixture.componentRef.setInput('countries', COUNTRIES);
    fixture.componentInstance.saved.subscribe((answer) => saved.push(answer));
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
    return host.querySelector('[data-form-error]')!.textContent!.trim();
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
    host.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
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
      });
      expect(host.querySelector('button[type=submit]')!.textContent).toContain('Adding…');

      answer.next(LISBON);
      answer.complete();
      await fixture.whenStable();
      expect(saved).toEqual([LISBON]);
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

    it('sends back the meetings and the contact untouched: a missing one is deleted', async () => {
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
      });
    });

    it('shows the church as it was saved', async () => {
      await setUp(LISBON);
      const answer = { ...LISBON, city: 'Lisboa centro' };
      update.mockReturnValue(of(answer));
      await fill('city', ' Lisboa centro ');
      await submitForm();
      expect(field('city').value).toBe('Lisboa centro');
      expect(saved).toEqual([answer]);
    });

    it('keeps the open languages and the focus where they were after saving', async () => {
      await setUp(LISBON);
      const [english, french] = LISBON.translations;
      const spanish = { languageCode: 'es', name: 'Iglesia', city: null, description: null };
      update.mockReturnValue(of({ ...LISBON, translations: [english, spanish, french] }));
      const box = field('name-es');
      const details = box.closest('details')!;
      details.open = true;
      box.focus();
      await fill('name-es', ' Iglesia ');
      await submitForm();

      expect(field('name-es')).toBe(box);
      expect(box.value).toBe('Iglesia');
      expect(details.open).toBe(true);
      expect(document.activeElement).toBe(box);
    });

    it('never suggests another web address', async () => {
      await setUp(LISBON);
      await fill('city', 'Porto');
      expect(typedForSlug()).toBeUndefined();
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
      ['UNKNOWN_MEETING_TYPE', 'Someone else has changed'],
      ['RESOURCE_NOT_FOUND', 'moved this church to the trash'],
      ['NETWORK_ERROR', "couldn't be saved"],
    ])('says %s above the buttons', async (code, message) => {
      const failure = await refuse(code);
      expect(formAlert()).toContain(message);
      expect(failure.isHandled).toBe(true);
      // What was typed stays
      expect(field('city').value).toBe('Lisboa');
    });
  });
});
