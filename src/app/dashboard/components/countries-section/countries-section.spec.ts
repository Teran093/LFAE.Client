import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { CountrySummary } from '../../../core/models/country';
import { UserRole } from '../../../core/models/current-user';
import { Language } from '../../../core/models/language';
import { AuthService } from '../../../core/services/auth.service';
import { CountryService } from '../../../core/services/country.service';
import { LanguageService } from '../../../core/services/language.service';
import { NotificationService } from '../../../core/services/notification.service';
import { CountriesSection } from './countries-section';

const LANGUAGES: Language[] = [
  { code: 'en', name: 'English', active: true, isDefault: true },
  { code: 'es', name: 'Spanish', active: true, isDefault: false },
];
const BELGIUM: CountrySummary = {
  code: 'BE',
  name: 'Belgium',
  translations: [
    { languageCode: 'en', name: 'Belgium' },
    { languageCode: 'es', name: 'Bélgica' },
  ],
  churchCount: 0,
};
const SPAIN: CountrySummary = {
  code: 'ES',
  name: 'Spain',
  translations: [{ languageCode: 'en', name: 'Spain' }],
  churchCount: 1,
};

/** Just the parts of httpResource the section reads, already loaded with this value. */
function loaded<T>(value: T) {
  return {
    status: () => 'resolved',
    hasValue: () => true,
    value: signal(value),
    isLoading: () => false,
    error: () => undefined,
    reload: vi.fn(),
  };
}

describe('CountriesSection', () => {
  let fixture: ComponentFixture<CountriesSection>;
  let host: HTMLElement;
  let countries: ReturnType<typeof loaded<CountrySummary[]>>;
  let deleteCountry: ReturnType<typeof vi.fn>;
  let success: ReturnType<typeof vi.fn>;

  beforeAll(() => {
    // jsdom has no showModal() or close(): just toggle the open attribute
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  async function setUp(
    role: UserRole,
    list = [BELGIUM, SPAIN],
    languages = LANGUAGES,
  ): Promise<void> {
    countries = loaded(list);
    deleteCountry = vi.fn();
    success = vi.fn();
    const detailResource = () => loaded({ code: 'ES', translations: [], usedBy: [] });
    const availableCodesResource = () => loaded(['AT']);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: CountryService,
          useValue: { countries, detailResource, availableCodesResource, delete: deleteCountry },
        },
        { provide: LanguageService, useValue: { languages: loaded(languages) } },
        { provide: AuthService, useValue: { user: signal({ id: '1', role }) } },
        { provide: NotificationService, useValue: { success } },
      ],
    });
    fixture = TestBed.createComponent(CountriesSection);
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  /** The country rows' text, with the spaces tidied up. */
  function rows(): string[] {
    return [...host.querySelectorAll('[data-country]')].map((row) =>
      row.textContent!.replace(/\s+/g, ' ').trim(),
    );
  }

  function button(text: string): HTMLButtonElement | undefined {
    return [...host.querySelectorAll('button')].find((b) =>
      b.textContent!.replace(/\s+/g, ' ').trim().startsWith(text),
    );
  }

  /** The one in the title row: the closed form has an "Add country" button too. */
  function addButton(): HTMLButtonElement | null {
    return host.querySelector<HTMLButtonElement>('.dash-head button');
  }

  function confirmDialog(): HTMLDialogElement {
    return host.querySelector('app-confirm-dialog dialog')!;
  }

  function formDialog(): HTMLDialogElement {
    return host.querySelector('app-country-form-dialog dialog')!;
  }

  function churchesDialog(): HTMLDialogElement {
    return host.querySelector('app-country-churches-dialog dialog')!;
  }

  async function click(target: HTMLButtonElement): Promise<void> {
    target.click();
    await fixture.whenStable();
  }

  /** Asks to delete Belgium, then presses the confirmation's last button (confirm). */
  async function confirmDelete(): Promise<void> {
    await click(button('Delete Belgium')!);
    await click([...confirmDialog().querySelectorAll('button')].at(-1)!);
  }

  it('lists each country with its other names and how many churches it has', async () => {
    await setUp('owner');

    expect(rows()[0]).toContain('Belgium');
    expect(rows()[0]).toContain('Bélgica (Spanish)');
    expect(rows()[0]).not.toContain('(English)');
    expect(rows()[0]).toContain('No churches');
    expect(rows()[1]).toContain('1 church');
  });

  it('refreshes the list when it opens, as churches may have come or gone', async () => {
    await setUp('contributor');
    expect(countries.reload).toHaveBeenCalledOnce();
  });

  it('shows which churches a country has', async () => {
    await setUp('contributor');
    await click(button('1 church')!);
    expect(churchesDialog().open).toBe(true);
  });

  it.each<UserRole>(['editor', 'contributor'])(
    'lets the role %s read, but not change anything',
    async (role) => {
      await setUp(role);
      expect(rows()).toHaveLength(2);
      expect(button('Delete Belgium')).toBeUndefined();
      expect(button('Edit Belgium')).toBeUndefined();
      expect(addButton()).toBeNull();
    },
  );

  it('opens the form empty to add, and with the names to edit', async () => {
    await setUp('owner');
    await click(addButton()!);
    expect(formDialog().open).toBe(true);
    expect(formDialog().querySelector('h2')!.textContent).toContain('Add a country');

    formDialog().close();
    await click(button('Edit Belgium')!);
    expect(formDialog().open).toBe(true);
    expect(formDialog().querySelector('h2')!.textContent).toContain('Edit Belgium');
  });

  it("offers no form without the languages, as it couldn't ask for any name", async () => {
    await setUp('owner', [BELGIUM], []);
    expect(addButton()).toBeNull();
    expect(button('Edit Belgium')).toBeUndefined();
    expect(button('Delete Belgium')).toBeDefined();
  });

  it('deletes after the confirmation, says so and keeps the focus in the section', async () => {
    await setUp('owner');
    document.body.append(host);
    deleteCountry.mockReturnValue(of(undefined));

    await click(button('Delete Belgium')!);
    expect(confirmDialog().open).toBe(true);
    expect(deleteCountry).not.toHaveBeenCalled();

    await click([...confirmDialog().querySelectorAll('button')].at(-1)!);
    expect(deleteCountry).toHaveBeenCalledWith('BE');
    expect(success).toHaveBeenCalledWith('Belgium was deleted.');
    expect(confirmDialog().open).toBe(false);
    expect(document.activeElement).toBe(host.querySelector('h2'));
  });

  it('shows the churches instead of the confirmation when the country is in use', async () => {
    await setUp('owner');
    await click(button('Delete Spain')!);
    expect(confirmDialog().open).toBe(false);
    expect(churchesDialog().open).toBe(true);
  });

  it('explains a refused delete and refreshes the list, as a church was added meanwhile', async () => {
    await setUp('owner');
    const error = new AppError('In use', 'COUNTRY_IN_USE');
    deleteCountry.mockReturnValue(throwError(() => error));

    countries.reload.mockClear();
    await confirmDelete();

    expect(confirmDialog().open).toBe(true);
    expect(confirmDialog().querySelector('[role=alert]')!.textContent).toContain('church');
    expect(error.isHandled).toBe(true);
    expect(countries.reload).toHaveBeenCalled();
    expect(success).not.toHaveBeenCalled();
  });

  it('says so when there are no countries', async () => {
    await setUp('owner', []);
    expect(host.textContent).toContain('No countries yet');
  });
});
