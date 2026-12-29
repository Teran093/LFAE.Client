import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { DashboardChurchSummary, SlugSuggestion } from '../../../core/models/dashboard-church';
import { DashboardEvent, EventSlugSource } from '../../../core/models/dashboard-event';
import { Language } from '../../../core/models/language';
import { CountryService } from '../../../core/services/country.service';
import { DashboardChurchService } from '../../../core/services/dashboard-church.service';
import { DashboardEventService } from '../../../core/services/dashboard-event.service';
import { EventForm } from './event-form';

const LANGUAGES: Language[] = [
  { code: 'es', name: 'Spanish', active: true, isDefault: false },
  { code: 'en', name: 'English', active: true, isDefault: true },
];
const COUNTRIES = [
  { code: 'ES', name: 'Spain', translations: [], churchCount: 1 },
  { code: 'PT', name: 'Portugal', translations: [], churchCount: 0 },
];
const CHURCHES = [
  { id: 'c1', name: 'Church in Madrid', city: 'Madrid' },
  { id: 'c2', name: 'CODE', city: 'Torres Vedras' },
] as DashboardChurchSummary[];

/** An event at a rented place, with everything filled in. */
const CONFERENCE: DashboardEvent = {
  id: '1',
  published: true,
  slug: 'conference-2099',
  startDate: '2099-12-05',
  endDate: '2099-12-07',
  startTime: '20:00',
  endTime: '13:00',
  churchId: null,
  place: {
    venue: 'Hotel Example',
    address: 'Example street 1',
    city: 'Lisboa',
    countryCode: 'PT',
    latitude: 38.7223,
    longitude: -9.1393,
  },
  registration: 'open',
  registrationUrl: 'https://example.com/form',
  translations: [
    {
      languageCode: 'en',
      title: 'Conference',
      summary: 'Three days.',
      description: 'One.\n\nTwo.',
      city: 'Lisbon',
    },
  ],
  cover: null,
  createdAt: '2026-12-20T10:00:00Z',
  updatedAt: '2026-12-20T10:00:00Z',
  version: 3,
};

describe('EventForm', () => {
  let fixture: ComponentFixture<EventForm>;
  let host: HTMLElement;
  let typedForSlug: () => EventSlugSource | undefined;
  let suggestion: ReturnType<typeof signal<SlugSuggestion | undefined>>;
  let create: ReturnType<typeof vi.fn>;
  let update: ReturnType<typeof vi.fn>;
  let reloadCountries: ReturnType<typeof vi.fn>;
  let reloadChurches: ReturnType<typeof vi.fn>;
  let saved: DashboardEvent[];
  let failures: string[];
  let unchanged: number;
  let isCoverChanged: boolean;

  async function setUp(event: DashboardEvent | null = null): Promise<void> {
    Element.prototype.scrollIntoView ??= () => undefined;
    suggestion = signal<SlugSuggestion | undefined>(undefined);
    create = vi.fn().mockReturnValue(of(CONFERENCE));
    update = vi.fn().mockReturnValue(of(CONFERENCE));
    reloadCountries = vi.fn();
    reloadChurches = vi.fn();
    saved = [];
    failures = [];
    unchanged = 0;
    isCoverChanged = false;
    const slugSuggestionResource = (typed: () => EventSlugSource | undefined) => {
      typedForSlug = typed;
      return { hasValue: () => suggestion() !== undefined, value: suggestion };
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: DashboardEventService, useValue: { slugSuggestionResource, create, update } },
        { provide: DashboardChurchService, useValue: { churches: { reload: reloadChurches } } },
        { provide: CountryService, useValue: { countries: { reload: reloadCountries } } },
      ],
    });
    fixture = TestBed.createComponent(EventForm);
    fixture.componentRef.setInput('event', event);
    fixture.componentRef.setInput('languages', LANGUAGES);
    fixture.componentRef.setInput('countries', COUNTRIES);
    fixture.componentRef.setInput('churches', CHURCHES);
    fixture.componentRef.setInput('hasOtherChanges', () => isCoverChanged);
    fixture.componentInstance.saved.subscribe((answer) => saved.push(answer));
    fixture.componentInstance.failed.subscribe((message) => failures.push(message));
    fixture.componentInstance.unchanged.subscribe(() => unchanged++);
    host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    await fixture.whenStable();
  }

  function field(id: string): HTMLInputElement {
    return host.querySelector<HTMLInputElement>(`#event-${id}`)!;
  }

  function error(id: string): string | undefined {
    return host.querySelector(`#event-${id}-error`)?.textContent?.trim();
  }

  /** Types in a field and leaves it, as a person would. */
  async function fill(id: string, value: string): Promise<void> {
    field(id).value = value;
    field(id).dispatchEvent(new Event('input', { bubbles: true }));
    field(id).dispatchEvent(new Event('change', { bubbles: true }));
    field(id).dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  async function choose(value: string): Promise<void> {
    host.querySelector<HTMLInputElement>(`input[type=radio][value=${value}]`)!.click();
    await fixture.whenStable();
  }

  async function submitForm(): Promise<void> {
    host.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  /** The least an event needs. */
  async function fillRequired(): Promise<void> {
    await fill('start-date', '05/12/2099');
    await fill('church', 'c1');
    await fill('title-en', 'Youth day');
    await fill('slug', 'youth-day');
  }

  it('asks for what is missing in an empty form', async () => {
    await setUp();
    await submitForm();
    expect(create).not.toHaveBeenCalled();
    expect(error('start-date')).toBe('Enter the day.');
    expect(error('church')).toBe('Choose a church.');
    expect(error('title-en')).toBe('Enter the title in English.');
    expect(error('title-es')).toBeUndefined();
    expect(error('slug')).toBe('Enter the web address.');
    expect(document.activeElement).toBe(field('start-date'));
  });

  it('adds an event at a church, with what was left empty as null', async () => {
    await setUp();
    await fillRequired();
    await submitForm();
    expect(create).toHaveBeenCalledExactlyOnceWith({
      slug: 'youth-day',
      startDate: '2099-12-05',
      endDate: null,
      startTime: null,
      endTime: null,
      churchId: 'c1',
      place: null,
      registration: 'coming_soon',
      registrationUrl: null,
      translations: [
        { languageCode: 'en', title: 'Youth day', summary: null, description: null, city: null },
      ],
      version: null,
    });
    expect(saved).toEqual([CONFERENCE]);
  });

  it('fills in a saved event, and sends it back as it was', async () => {
    await setUp(CONFERENCE);
    expect(field('start-date').value).toBe('05/12/2099');
    expect(field('coordinates').value).toBe('38.7223, -9.1393');
    await fill('title-en', 'New name');
    await submitForm();
    const { slug, startDate, endDate, startTime, endTime, churchId, place } = CONFERENCE;
    expect(update).toHaveBeenCalledExactlyOnceWith('1', {
      slug,
      startDate,
      endDate,
      startTime,
      endTime,
      churchId,
      place,
      registration: 'open',
      registrationUrl: 'https://example.com/form',
      translations: [{ ...CONFERENCE.translations[0], title: 'New name' }],
      version: 3,
    });
  });

  it('leaves the open languages open after saving', async () => {
    await setUp(CONFERENCE);
    const spanish = field('title-es').closest('details')!;
    spanish.open = true;
    await fill('title-en', 'Another title');
    await submitForm();
    expect(saved).toHaveLength(1);
    expect(field('title-es').closest('details')).toBe(spanish);
    expect(spanish.open).toBe(true);
  });

  it('says so when there is nothing to save', async () => {
    await setUp(CONFERENCE);
    await submitForm();
    expect(unchanged).toBe(1);
    expect(update).not.toHaveBeenCalled();
  });

  it('goes on when only the cover is different', async () => {
    await setUp(CONFERENCE);
    isCoverChanged = true;
    await submitForm();
    expect(unchanged).toBe(0);
    expect(saved).toEqual([CONFERENCE]);
  });

  it('never says there is nothing to save with an unreadable day in its box', async () => {
    await setUp(CONFERENCE);
    await fill('end-date', '31/02/2099');
    await submitForm();
    expect(unchanged).toBe(0);
    expect(update).not.toHaveBeenCalled();
    expect(error('end-date')).toBe('Enter a day like 25/12/2026.');
  });

  describe('when', () => {
    it('refuses a last day before the first one', async () => {
      await setUp(CONFERENCE);
      await fill('end-date', '04/12/2099');
      expect(error('end-date')).toBe('The last day comes before the first one.');
    });

    it('takes the same last day as a one-day event', async () => {
      await setUp(CONFERENCE);
      await fill('end-date', '05/12/2099');
      await fill('end-time', '22:00');
      await submitForm();
      expect(update.mock.calls[0][1]).toMatchObject({ endDate: null, endTime: '22:00' });
    });

    it('needs the end after the start on the same day, but not over several', async () => {
      await setUp(CONFERENCE);
      expect(error('end-time')).toBeUndefined();
      await fill('end-date', '');
      await fill('end-time', '13:00');
      expect(error('end-time')).toContain('after the start');
      await fill('end-time', '21:30');
      expect(error('end-time')).toBeUndefined();
    });

    it('needs a start for an end', async () => {
      await setUp(CONFERENCE);
      await fill('start-time', '');
      await fill('end-time', '13:00');
      expect(error('end-time')).toBe('Enter the start time too.');
    });

    it('warns that an event in the past is not shown', async () => {
      await setUp(CONFERENCE);
      expect(host.textContent).not.toContain('already over');
      await fill('start-date', '01/02/2020');
      await fill('end-date', '');
      expect(host.textContent).toContain('already over');
    });
  });

  describe('where', () => {
    it('asks for the place only when it is not a church', async () => {
      await setUp();
      expect(field('city')).toBeNull();
      expect(field('city-en')).toBeNull();
      await choose('other');
      expect(field('church')).toBeNull();
      await submitForm();
      expect(error('country')).toBe('Choose a country.');
      expect(error('city')).toBe('Enter the city.');
    });

    it('sends only the church after changing from another place', async () => {
      await setUp(CONFERENCE);
      await choose('church');
      await fill('church', 'c2');
      await submitForm();
      const body = update.mock.calls[0][1];
      expect(body).toMatchObject({ churchId: 'c2', place: null });
      expect(body.translations[0].city).toBeNull();
    });

    it('keeps the church of a past event although it is in the trash', async () => {
      await setUp({ ...CONFERENCE, churchId: 'gone', place: null });
      expect(field('church').value).toBe('gone');
      expect(host.querySelector('#event-church')!.textContent).toContain('in the trash');
    });

    it('refuses a position it cannot read', async () => {
      await setUp(CONFERENCE);
      await fill('coordinates', 'near the river');
      expect(error('coordinates')).toContain('two numbers');
    });
  });

  describe('registration', () => {
    it('needs the form while it is open, with https', async () => {
      await setUp();
      await choose('not_needed');
      expect(field('registration-url')).toBeNull();
      await choose('open');
      await submitForm();
      expect(error('registration-url')).toBe('Enter the address of the form.');
      await fill('registration-url', 'forms.example.com/a');
      expect(error('registration-url')).toContain('https://');
      await fill('registration-url', 'https://forms.example.com/a');
      expect(error('registration-url')).toBeUndefined();
    });

    it('starts as coming soon, which can wait for the form', async () => {
      await setUp();
      await fillRequired();
      await submitForm();
      expect(create.mock.calls[0][0]).toMatchObject({
        registration: 'coming_soon',
        registrationUrl: null,
      });
    });
  });

  describe('the web address', () => {
    it('is suggested from the title and the year', async () => {
      await setUp();
      expect(typedForSlug()).toBeUndefined();
      await fill('title-en', 'Youth day');
      expect(typedForSlug()).toEqual({ title: 'Youth day', year: null });
      await fill('start-date', '05/12/2099');
      expect(typedForSlug()).toEqual({ title: 'Youth day', year: 2099 });

      suggestion.set({ slug: 'youth-day-2099' });
      await fixture.whenStable();
      expect(field('slug').value).toBe('youth-day-2099');
    });

    it('is not replaced once the person writes it', async () => {
      await setUp();
      await fill('slug', 'mine');
      suggestion.set({ slug: 'youth-day' });
      await fixture.whenStable();
      expect(field('slug').value).toBe('mine');
    });

    it('stays the same for a saved event', async () => {
      await setUp(CONFERENCE);
      await fill('title-en', 'Another');
      expect(typedForSlug()).toBeUndefined();
    });
  });

  describe('what the API refuses', () => {
    async function refuse(code: string): Promise<void> {
      await setUp(CONFERENCE);
      update.mockReturnValue(throwError(() => new AppError('No', code)));
      await fill('title-en', 'New name');
      await submitForm();
      expect(saved).toEqual([]);
    }

    it.each([
      ['EVENT_SLUG_TAKEN', 'slug', 'Another event'],
      ['EVENT_SLUG_IN_TRASH', 'slug', 'in the trash'],
      ['UNKNOWN_COUNTRY', 'country', 'no longer in the list'],
    ])('puts %s next to its field', async (code, id, message) => {
      await refuse(code);
      expect(error(id)).toContain(message);
      expect(failures).toEqual([]);
    });

    it.each(['UNKNOWN_CHURCH', 'EVENT_CHURCH_IN_TRASH'])('puts %s on the church', async (code) => {
      await setUp({ ...CONFERENCE, churchId: 'c1', place: null });
      update.mockReturnValue(throwError(() => new AppError('No', code)));
      await fill('title-en', 'New name');
      await submitForm();
      expect(error('church')).toContain('Choose another');
      expect(reloadChurches).toHaveBeenCalled();
    });

    it.each([
      ['EVENT_CHANGED', 'has changed since you opened it'],
      ['EVENT_TITLE_REQUIRED', 'default language has changed'],
      ['RESOURCE_NOT_FOUND', 'to the trash'],
      ['NETWORK_ERROR', "couldn't be saved"],
    ])('tells the page about %s', async (code, message) => {
      await refuse(code);
      expect(failures).toEqual([expect.stringContaining(message)]);
      expect(fixture.componentInstance.hasChanges()).toBe(true);
    });
  });
});
