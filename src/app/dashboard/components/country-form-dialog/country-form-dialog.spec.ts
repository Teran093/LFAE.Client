import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { CountryDetail, CountrySummary } from '../../../core/models/country';
import { Language } from '../../../core/models/language';
import { CountryService } from '../../../core/services/country.service';
import { LanguageService } from '../../../core/services/language.service';
import { NotificationService } from '../../../core/services/notification.service';
import { CountryFormDialog } from './country-form-dialog';

/** The API doesn't send the default first: the dialog has to. */
const LANGUAGES: Language[] = [
  { code: 'es', name: 'Spanish', active: true, isDefault: false },
  { code: 'en', name: 'English', active: true, isDefault: true },
  { code: 'fr', name: 'French', active: false, isDefault: false },
  { code: 'de', name: 'German', active: false, isDefault: false },
];
const SPAIN: CountrySummary = {
  code: 'ES',
  name: 'Spain',
  translations: [
    { languageCode: 'en', name: 'Spain' },
    { languageCode: 'es', name: 'España' },
    { languageCode: 'fr', name: 'Espagne' },
  ],
  churchCount: 2,
};

/** Just the parts of httpResource the dialog reads, already loaded with this value. */
function loaded<T>(value: T) {
  return {
    hasValue: () => true,
    value: signal(value),
    isLoading: () => false,
    error: signal<unknown>(undefined),
    reload: vi.fn(),
  };
}

describe('CountryFormDialog', () => {
  let fixture: ComponentFixture<CountryFormDialog>;
  let host: HTMLElement;
  let countries: ReturnType<typeof loaded<CountrySummary[]>>;
  let codes: ReturnType<typeof loaded<string[]>>;
  let codesNeeded: () => boolean;
  let create: ReturnType<typeof vi.fn>;
  let update: ReturnType<typeof vi.fn>;
  let success: ReturnType<typeof vi.fn>;

  beforeAll(() => {
    // jsdom has no showModal() or close(): just toggle the open attribute
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
    Element.prototype.scrollIntoView ??= () => undefined;
  });

  beforeEach(async () => {
    countries = loaded([SPAIN]);
    codes = loaded(['AT', 'BE', 'DE']);
    create = vi.fn();
    update = vi.fn();
    success = vi.fn();
    const availableCodesResource = (needed: () => boolean) => {
      codesNeeded = needed;
      return codes;
    };
    TestBed.configureTestingModule({
      providers: [
        {
          provide: CountryService,
          useValue: { countries, availableCodesResource, create, update },
        },
        { provide: LanguageService, useValue: { languages: loaded(LANGUAGES) } },
        { provide: NotificationService, useValue: { success } },
      ],
    });
    fixture = TestBed.createComponent(CountryFormDialog);
    host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    await fixture.whenStable();
  });

  function dialog(): HTMLDialogElement {
    return host.querySelector('dialog')!;
  }

  function input(id: string): HTMLInputElement {
    return host.querySelector<HTMLInputElement>(`#${id}`)!;
  }

  /** The language of each name field, in the order shown. */
  function nameFields(): string[] {
    return [...host.querySelectorAll('input[id^=country-name-]')].map((i) => i.id.slice(-2));
  }

  function formAlert(): string {
    return host.querySelector('form [data-form-error]')!.textContent!.trim();
  }

  async function type(id: string, value: string): Promise<void> {
    input(id).value = value;
    input(id).dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function open(country?: CountrySummary): Promise<void> {
    fixture.componentInstance.open(country);
    await fixture.whenStable();
  }

  async function choose(name: string): Promise<void> {
    await type('country-code', name);
    document.querySelector<HTMLElement>('[role=option]')!.click();
    await fixture.whenStable();
  }

  async function submitForm(): Promise<void> {
    host.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  describe('adding', () => {
    it('asks for the codes only once it opens, and again every time it reopens', async () => {
      expect(codesNeeded()).toBe(false);
      await open();
      expect(codesNeeded()).toBe(true);
      expect(codes.reload).not.toHaveBeenCalled();

      fixture.componentInstance.close();
      await open();
      expect(codes.reload).toHaveBeenCalledOnce();
    });

    it('starts on the country, with no names until one is chosen', async () => {
      await open();
      expect(dialog().open).toBe(true);
      expect(document.activeElement).toBe(input('country-code'));
      expect(nameFields()).toEqual([]);
    });

    it("suggests the name in every active language, the website's default first", async () => {
      await open();
      await choose('belg');
      expect(nameFields()).toEqual(['en', 'es']);
      expect(input('country-name-en').value).toBe('Belgium');
      expect(input('country-name-es').value).toBe('Bélgica');

      await choose('austria');
      expect(input('country-name-en').value).toBe('Austria');
    });

    it('finds a country by its name in another language', async () => {
      await open();
      await choose('alemania');
      expect(input('country-name-en').value).toBe('Germany');
    });

    it('sends the names, says so and closes', async () => {
      const answer = new Subject<CountryDetail>();
      create.mockReturnValue(answer);
      await open();
      await choose('belgium');
      await type('country-name-en', '  Kingdom of Belgium ');
      await type('country-name-es', '  ');
      await submitForm();

      // A language left empty isn't sent
      expect(create).toHaveBeenCalledWith({
        code: 'BE',
        translations: [{ languageCode: 'en', name: 'Kingdom of Belgium' }],
      });
      expect(host.querySelector('button[type=submit]')!.textContent).toContain('Adding…');

      answer.next({ code: 'BE', translations: [], usedBy: [] });
      answer.complete();
      await fixture.whenStable();
      expect(success).toHaveBeenCalledWith('Kingdom of Belgium was added.');
      expect(dialog().open).toBe(false);
    });

    it('needs a country, and its name in the default language', async () => {
      await open();
      await submitForm();
      expect(host.querySelector('#country-code-error')!.textContent).toContain('Choose a country.');
      expect(input('country-code').getAttribute('aria-invalid')).toBe('true');

      await choose('belgium');
      await type('country-name-en', '   ');
      await submitForm();
      expect(host.querySelector('#country-name-en-error')!.textContent).toContain(
        'Enter the name in English.',
      );
      expect(create).not.toHaveBeenCalled();
    });

    it('puts COUNTRY_EXISTS under the country', async () => {
      const error = new AppError('Exists', 'COUNTRY_EXISTS');
      create.mockReturnValue(throwError(() => error));
      await open();
      await choose('belgium');
      await submitForm();
      expect(host.querySelector('#country-code-error')!.textContent).toContain('already');
      expect(error.isHandled).toBe(true);
      expect(countries.reload).toHaveBeenCalled();
    });

    it('puts COUNTRY_NAME_TAKEN under the name another country has', async () => {
      create.mockReturnValue(throwError(() => new AppError('Taken', 'COUNTRY_NAME_TAKEN')));
      await open();
      await choose('belgium');
      await type('country-name-es', 'españa');
      await submitForm();
      expect(host.querySelector('#country-name-es-error')!.textContent).toContain(
        'Another country already has this name.',
      );
      expect(host.querySelector('#country-name-en-error')).toBeNull();
      expect(formAlert()).toBe('');
    });

    it("says it above the buttons when it can't tell which name is taken", async () => {
      create.mockReturnValue(throwError(() => new AppError('Taken', 'COUNTRY_NAME_TAKEN')));
      await open();
      await choose('belgium');
      await submitForm();
      expect(formAlert()).toContain('Another country already has one of these names.');
    });

    it('shows any other error above the buttons', async () => {
      const error = new AppError('Offline', 'NETWORK_ERROR');
      create.mockReturnValue(throwError(() => error));
      await open();
      await choose('belgium');
      await submitForm();
      expect(formAlert()).toContain("The country couldn't be added.");
      expect(error.isHandled).toBe(true);
      expect(dialog().open).toBe(true);
    });

    it("offers to try again when the codes can't be loaded", async () => {
      codes.error.set(new Error('offline'));
      codes.hasValue = () => false;
      await open();
      const retry = [...host.querySelectorAll('button')].find((b) =>
        b.textContent!.includes('Try again'),
      )!;
      retry.click();
      expect(codes.reload).toHaveBeenCalledOnce();
    });
  });

  describe('editing', () => {
    it('shows the saved names, those of inactive languages too, and never asks for codes', async () => {
      await open(SPAIN);
      expect(host.querySelector('h2')!.textContent).toContain('Edit Spain');
      expect(input('country-code')).toBeNull();
      // French is inactive, but leaving it out would delete its name. German has none
      expect(nameFields()).toEqual(['en', 'es', 'fr']);
      expect(input('country-name-fr').value).toBe('Espagne');
      expect(document.activeElement).toBe(input('country-name-en'));
      expect(codesNeeded()).toBe(false);
    });

    it("shows the new country's names when it reopens", async () => {
      await open(SPAIN);
      fixture.componentInstance.close();
      const names = [{ languageCode: 'en', name: 'Portugal' }];
      await open({ code: 'PT', name: 'Portugal', translations: names, churchCount: 0 });
      expect(nameFields()).toEqual(['en', 'es']);
      expect(input('country-name-en').value).toBe('Portugal');
    });

    it('sends every name and says so', async () => {
      update.mockReturnValue(of({ code: 'ES', translations: [], usedBy: [] }));
      await open(SPAIN);
      await type('country-name-es', 'Reino de España');
      await submitForm();
      expect(update).toHaveBeenCalledWith('ES', {
        translations: [
          { languageCode: 'en', name: 'Spain' },
          { languageCode: 'es', name: 'Reino de España' },
          { languageCode: 'fr', name: 'Espagne' },
        ],
      });
      expect(success).toHaveBeenCalledWith("Spain's names were saved.");
      expect(dialog().open).toBe(false);
    });

    it('just closes when nothing changed', async () => {
      await open(SPAIN);
      await submitForm();
      expect(update).not.toHaveBeenCalled();
      expect(success).not.toHaveBeenCalled();
      expect(dialog().open).toBe(false);
    });

    it('suggests the name a language activated later lacks, marked as not saved', async () => {
      const [english] = SPAIN.translations;
      await open({ ...SPAIN, translations: [english] });
      expect(input('country-name-es').value).toBe('España');
      expect(host.querySelector('#country-name-es-hint')!.textContent).toContain('not saved');
      expect(host.querySelector('#country-name-en-hint')).toBeNull();

      update.mockReturnValue(of({ code: 'ES', translations: [], usedBy: [] }));
      await submitForm();
      expect(update).toHaveBeenCalledOnce();
    });

    it('says so when the country was deleted meanwhile', async () => {
      update.mockReturnValue(throwError(() => new AppError('Gone', 'RESOURCE_NOT_FOUND')));
      await open(SPAIN);
      await type('country-name-en', 'Kingdom of Spain');
      await submitForm();
      expect(formAlert()).toContain('Someone has deleted this country.');
      expect(countries.reload).toHaveBeenCalled();
    });
  });
});
