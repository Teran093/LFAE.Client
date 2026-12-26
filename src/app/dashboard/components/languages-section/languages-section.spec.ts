import { ErrorHandler, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { CountrySummary } from '../../../core/models/country';
import { UserRole } from '../../../core/models/current-user';
import { Language } from '../../../core/models/language';
import { AuthService } from '../../../core/services/auth.service';
import { CountryService } from '../../../core/services/country.service';
import { LanguageService } from '../../../core/services/language.service';
import { NotificationService } from '../../../core/services/notification.service';
import { LanguagesSection } from './languages-section';

/** The default isn't first: the section has to put it there. */
const LANGUAGES: Language[] = [
  { code: 'fr', name: 'French', active: false, isDefault: false },
  { code: 'en', name: 'English', active: true, isDefault: true },
  { code: 'es', name: 'Spanish', active: true, isDefault: false },
];
const COUNTRIES: CountrySummary[] = [
  {
    code: 'ES',
    name: 'Spain',
    translations: [
      { languageCode: 'en', name: 'Spain' },
      { languageCode: 'es', name: 'España' },
    ],
    churchCount: 1,
  },
  {
    code: 'BE',
    name: 'Belgium',
    translations: [{ languageCode: 'en', name: 'Belgium' }],
    churchCount: 0,
  },
];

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

describe('LanguagesSection', () => {
  let fixture: ComponentFixture<LanguagesSection>;
  let host: HTMLElement;
  let languages: ReturnType<typeof loaded<Language[]>>;
  let countries: ReturnType<typeof loaded<CountrySummary[]>>;
  let update: ReturnType<typeof vi.fn>;
  let success: ReturnType<typeof vi.fn>;
  let handleError: ReturnType<typeof vi.fn>;

  beforeAll(() => {
    // jsdom has no showModal() or close(): just toggle the open attribute
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  async function setUp(role: UserRole = 'owner'): Promise<void> {
    languages = loaded(LANGUAGES);
    countries = loaded(COUNTRIES);
    update = vi.fn(() => of(undefined));
    success = vi.fn();
    handleError = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: LanguageService, useValue: { languages, update } },
        { provide: CountryService, useValue: { countries } },
        { provide: AuthService, useValue: { user: signal({ id: '1', role }) } },
        { provide: NotificationService, useValue: { success } },
        { provide: ErrorHandler, useValue: { handleError } },
      ],
    });
    fixture = TestBed.createComponent(LanguagesSection);
    host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    await fixture.whenStable();
  }

  /** The language rows' text, with the spaces tidied up. */
  function rows(): string[] {
    return [...host.querySelectorAll('[data-language]')].map((row) =>
      row.textContent!.replace(/\s+/g, ' ').trim(),
    );
  }

  function switchOf(name: string): HTMLButtonElement | undefined {
    return [...host.querySelectorAll<HTMLButtonElement>('[role=switch]')].find((s) =>
      s.textContent!.includes(name),
    );
  }

  function makeDefault(name: string): HTMLButtonElement | undefined {
    return [...host.querySelectorAll<HTMLButtonElement>('[data-language] button')].find((b) =>
      b.textContent!.replace(/\s+/g, ' ').includes(`Make ${name} the default`),
    );
  }

  function confirmDialog(): HTMLDialogElement {
    return host.querySelector('app-confirm-dialog dialog')!;
  }

  async function click(target: HTMLButtonElement): Promise<void> {
    target.click();
    await fixture.whenStable();
  }

  /** Presses "Make default" on Spanish, then the confirmation's last button (confirm). */
  async function confirmSpanish(): Promise<void> {
    await click(makeDefault('Spanish')!);
    await click([...confirmDialog().querySelectorAll('button')].at(-1)!);
  }

  it('lists every language with its state, the default first', async () => {
    await setUp();
    expect(rows()).toHaveLength(3);
    expect(rows()[0]).toMatch(/English.*Default.*Active/);
    expect(rows()[1]).toMatch(/French.*Off/);
    expect(rows()[2]).toMatch(/Spanish.*Active/);
  });

  it('turns a language on and off, and says so', async () => {
    await setUp();
    expect(switchOf('French')!.getAttribute('aria-checked')).toBe('false');
    await click(switchOf('French')!);
    expect(update).toHaveBeenCalledWith('fr', { active: true, isDefault: false });
    expect(success).toHaveBeenCalledWith('French is active now.');

    expect(switchOf('Spanish')!.getAttribute('aria-checked')).toBe('true');
    await click(switchOf('Spanish')!);
    expect(update).toHaveBeenCalledWith('es', { active: false, isDefault: false });
    expect(success).toHaveBeenCalledWith('Spanish is off now.');
  });

  it('ignores more presses while one is being saved', async () => {
    await setUp();
    const answer = new Subject<void>();
    update.mockReturnValue(answer);
    await click(switchOf('French')!);
    await click(switchOf('French')!);
    await click(switchOf('Spanish')!);
    expect(update).toHaveBeenCalledOnce();

    answer.complete();
    await fixture.whenStable();
    await click(switchOf('Spanish')!);
    expect(update).toHaveBeenCalledTimes(2);
  });

  it('reports a change that fails, and reloads the list as it may be out of date', async () => {
    await setUp();
    const error = new AppError('Offline', 'NETWORK_ERROR');
    update.mockReturnValue(throwError(() => error));
    await click(switchOf('French')!);
    expect(handleError).toHaveBeenCalledWith(error);
    expect(languages.reload).toHaveBeenCalled();
    expect(success).not.toHaveBeenCalled();
  });

  it("doesn't let the default be turned off, nor an inactive language be the default", async () => {
    await setUp();
    expect(switchOf('English')).toBeUndefined();
    expect(makeDefault('English')).toBeUndefined();
    expect(makeDefault('French')).toBeUndefined();
    expect(makeDefault('Spanish')).toBeDefined();
  });

  it('changes the default after the confirmation, and reloads the countries named in it', async () => {
    await setUp();
    await click(makeDefault('Spanish')!);
    expect(confirmDialog().open).toBe(true);
    // Belgium has no name in Spanish
    expect(confirmDialog().textContent).toContain('1 country has no name in Spanish');
    expect(update).not.toHaveBeenCalled();

    await click([...confirmDialog().querySelectorAll('button')].at(-1)!);
    expect(update).toHaveBeenCalledWith('es', { active: true, isDefault: true });
    expect(success).toHaveBeenCalledWith('Spanish is the default language now.');
    expect(countries.reload).toHaveBeenCalled();
    expect(confirmDialog().open).toBe(false);
    // The pressed button disappears, so the focus goes to the section's title
    expect(document.activeElement).toBe(host.querySelector('h2'));
  });

  it('keeps the confirmation open with the reason when it fails', async () => {
    await setUp();
    const error = new AppError('Offline', 'NETWORK_ERROR');
    update.mockReturnValue(throwError(() => error));
    await confirmSpanish();
    expect(confirmDialog().open).toBe(true);
    expect(confirmDialog().querySelector('[role=alert]')!.textContent).toContain("didn't work");
    expect(error.isHandled).toBe(true);
  });

  it.each<UserRole>(['editor', 'contributor'])('shows the role %s the list only', async (role) => {
    await setUp(role);
    expect(rows()).toHaveLength(3);
    expect(host.querySelectorAll('[data-language] button')).toHaveLength(0);
  });
});
