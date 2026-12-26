import { signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { UserRole } from '../../../core/models/current-user';
import { DashboardChurch } from '../../../core/models/dashboard-church';
import { AuthService } from '../../../core/services/auth.service';
import { CountryService } from '../../../core/services/country.service';
import { DashboardChurchService } from '../../../core/services/dashboard-church.service';
import { LanguageService } from '../../../core/services/language.service';
import { MeetingTypeService } from '../../../core/services/meeting-type.service';
import { NotificationService } from '../../../core/services/notification.service';
import { UnsavedChangesService } from '../../../core/services/unsaved-changes.service';
import { ChurchPhotos } from '../../components/church-photos/church-photos';
import { DashboardChurchPage } from './dashboard-church-page';

const MADRID: DashboardChurch = {
  id: '1',
  type: 'church',
  slug: 'madrid',
  countryCode: 'ES',
  city: 'Madrid',
  address: null,
  latitude: null,
  longitude: null,
  translations: [
    {
      languageCode: 'en',
      name: 'Church in Madrid',
      city: null,
      description: 'First paragraph.\n\nSecond one.',
    },
  ],
  meetings: [{ meetingTypeId: '7', weekday: 'sunday', startTime: '11:00' }],
  contact: {
    name: 'Ana',
    email: null,
    phone: '+34 600 000 000',
    // Contributors never get the note
    currentConsent: { givenAt: '2026-12-01', note: null, recordedAt: '2026-12-01T10:00:00Z' },
  },
  cover: null,
  gallery: [],
  createdAt: '2026-12-20T10:00:00Z',
  updatedAt: '2026-12-20T10:00:00Z',
  version: 3,
};

/** Just the parts of httpResource the page reads. `undefined`: it has no value. */
function resource<T>(initial: T | undefined, failure?: unknown) {
  const value = signal(initial);
  const status = signal(failure ? 'error' : initial === undefined ? 'loading' : 'resolved');
  return {
    status,
    hasValue: () => status() !== 'error' && value() !== undefined,
    value,
    set: (next: T) => value.set(next),
    isLoading: () => initial === undefined && !failure,
    error: () => failure,
    reload: vi.fn(),
  };
}

describe('DashboardChurchPage', () => {
  afterEach(() => page.remove());

  let fixture: ComponentFixture<DashboardChurchPage>;
  let page: HTMLElement;
  let countries: ReturnType<typeof resource<object[]>>;
  let meetingTypes: ReturnType<typeof resource<object[]>>;
  let hasChanges: () => boolean;
  let requestedId: () => string | undefined;
  let service: Record<'create' | 'update' | 'moveToTrash', ReturnType<typeof vi.fn>>;
  let success: ReturnType<typeof vi.fn>;
  let showError: ReturnType<typeof vi.fn>;
  let info: ReturnType<typeof vi.fn>;
  let dismiss: ReturnType<typeof vi.fn>;
  let navigate: ReturnType<typeof vi.spyOn>;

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
    options: { id?: string; role?: UserRole; detail?: object } = {},
  ): Promise<void> {
    const { id, role = 'editor' } = options;
    // Without an id there is nothing to load
    const detail =
      options.detail ??
      (id ? resource(MADRID) : { ...resource(undefined), isLoading: () => false });
    countries = resource<object[]>([
      { code: 'ES', name: 'Spain', translations: [], churchCount: 1 },
    ]);
    meetingTypes = resource<object[]>([{ id: '7', name: 'Prayer', churchCount: 0 }]);
    service = { create: vi.fn(), update: vi.fn(), moveToTrash: vi.fn() };
    success = vi.fn();
    showError = vi.fn().mockReturnValue(5);
    info = vi.fn().mockReturnValue(6);
    dismiss = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: new Map(id ? [['id', id]] : []) } },
        },
        {
          provide: DashboardChurchService,
          useValue: {
            ...service,
            churches: { reload: vi.fn() },
            detailResource: (chosen: () => string | undefined) => {
              requestedId = chosen;
              return detail;
            },
            slugSuggestionResource: () => resource(undefined),
          },
        },
        { provide: CountryService, useValue: { countries } },
        {
          provide: MeetingTypeService,
          useValue: { meetingTypes, detailResource: () => resource(undefined) },
        },
        {
          provide: LanguageService,
          useValue: {
            languages: resource([{ code: 'en', name: 'English', active: true, isDefault: true }]),
          },
        },
        { provide: AuthService, useValue: { user: signal({ id: '9', role }) } },
        { provide: NotificationService, useValue: { success, info, showError, dismiss } },
        {
          provide: UnsavedChangesService,
          useValue: { watch: (check: () => boolean) => (hasChanges = check) },
        },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(DashboardChurchPage);
    page = fixture.nativeElement as HTMLElement;
    document.body.append(page);
    await fixture.whenStable();
  }

  function button(text: string): HTMLButtonElement | undefined {
    return [...page.querySelectorAll('button')].find((b) => b.textContent!.trim() === text);
  }

  function dialog(): HTMLDialogElement {
    return page.querySelector('app-confirm-dialog dialog')!;
  }

  /** Presses the button of the header, which is outside the form. */
  async function submitForm(): Promise<void> {
    page.querySelector<HTMLButtonElement>('app-edit-header button')!.click();
    await fixture.whenStable();
  }

  function header(): string {
    return page.querySelector('app-edit-header')!.textContent!.replace(/\s+/g, ' ').trim();
  }

  /** Presses "Move to trash" and then the confirmation's last button. */
  async function moveToTrash(): Promise<void> {
    button('Move to trash')!.click();
    await fixture.whenStable();
    [...dialog().querySelectorAll('button')].at(-1)!.click();
    await fixture.whenStable();
  }

  it('opens an empty form for a new church, with no trash', async () => {
    await setUp();
    expect(requestedId()).toBeUndefined();
    expect(page.querySelector('h1')!.textContent).toContain('New church');
    expect(page.querySelector<HTMLInputElement>('#church-city')!.value).toBe('');
    expect(button('Move to trash')).toBeUndefined();
    expect(countries.reload).toHaveBeenCalled();
    expect(meetingTypes.reload).toHaveBeenCalled();
  });

  it('opens a church to edit it, and goes back to the list once it is saved', async () => {
    await setUp({ id: '1' });
    expect(requestedId()).toBe('1');
    expect(page.querySelector('h1')!.textContent).toContain('Church in Madrid');

    await typeCity('Madrid norte');
    const [english] = MADRID.translations;
    service.update.mockReturnValue(
      of({ ...MADRID, translations: [{ ...english, name: 'Madrid centre' }] }),
    );
    await submitForm();
    expect(success).toHaveBeenCalledWith('Madrid centre was saved.');
    expect(navigate).toHaveBeenCalledWith(['/dashboard/churches'], { replaceUrl: true });
  });

  it('goes back to the list once a new church is added', async () => {
    await setUp();
    service.create.mockReturnValue(of(MADRID));
    fillRequired();
    await submitForm();
    expect(success).toHaveBeenCalledWith('Church in Madrid was added.');
    expect(navigate).toHaveBeenCalledWith(['/dashboard/churches'], { replaceUrl: true });
  });

  /** The least a new church needs. */
  function fillRequired(): void {
    const values = {
      country: 'ES',
      city: 'Madrid',
      'name-en': 'Church in Madrid',
      slug: 'madrid',
    };
    for (const [id, value] of Object.entries(values)) {
      const field = page.querySelector<HTMLInputElement>(`#church-${id}`)!;
      field.value = value;
      field.dispatchEvent(new Event('input'));
      field.dispatchEvent(new Event('change'));
    }
  }

  async function typeCity(city: string): Promise<void> {
    const field = page.querySelector<HTMLInputElement>('#church-city')!;
    field.value = city;
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('has unsaved changes only while something is different', async () => {
    await setUp({ id: '1' });
    expect(hasChanges()).toBe(false);
    await typeCity('Madrid norte');
    expect(hasChanges()).toBe(true);
    await typeCity('Madrid');
    expect(hasChanges()).toBe(false);
  });

  it('says so in the header while there is something to save', async () => {
    await setUp({ id: '1' });
    expect(header()).not.toContain('Unsaved changes');
    await typeCity('Madrid norte');
    expect(header()).toContain('Unsaved changes');
    service.update.mockReturnValue(throwError(() => new AppError('Offline', 'NETWORK_ERROR')));
    await submitForm();
    expect(showError).toHaveBeenCalledWith(expect.stringContaining("couldn't be saved"));
    expect(header()).toContain('Unsaved changes');
  });

  it('takes the last error away when saving again, or leaving', async () => {
    await setUp({ id: '1' });
    await typeCity('Madrid norte');
    service.update.mockReturnValue(throwError(() => new AppError('Offline', 'NETWORK_ERROR')));
    await submitForm();
    expect(dismiss).not.toHaveBeenCalled();
    await submitForm();
    expect(dismiss).toHaveBeenCalledExactlyOnceWith(5);
    fixture.destroy();
    expect(dismiss).toHaveBeenCalledTimes(2);
  });

  it('says there is nothing to save, and stays on the page', async () => {
    await setUp({ id: '1' });
    await submitForm();
    expect(info).toHaveBeenCalledExactlyOnceWith('There are no changes to save.');
    expect(dismiss).not.toHaveBeenCalled();
    expect(service.update).not.toHaveBeenCalled();
    expect(success).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();

    // Pressing again replaces the message: they don't pile up
    await submitForm();
    expect(dismiss).toHaveBeenCalledExactlyOnceWith(6);
    expect(info).toHaveBeenCalledTimes(2);
  });

  it('counts an added meeting as a change', async () => {
    await setUp({ id: '1' });
    button('Add a meeting')!.click();
    await fixture.whenStable();
    expect(hasChanges()).toBe(true);
  });

  it('has nothing to lose once it is saved, or in the trash', async () => {
    await setUp({ id: '1' });
    await typeCity('Madrid norte');
    service.update.mockReturnValue(of(MADRID));
    // Checked at the moment of leaving, when the guard asks
    const seen: boolean[] = [];
    navigate.mockImplementation(async () => {
      seen.push(hasChanges());
      return true;
    });
    await submitForm();
    expect(seen).toEqual([false]);

    TestBed.resetTestingModule();
    await setUp({ id: '1' });
    await typeCity('Madrid norte');
    service.moveToTrash.mockReturnValue(of(undefined));
    await moveToTrash();
    expect(hasChanges()).toBe(false);
  });

  it('still has them when saving fails', async () => {
    await setUp({ id: '1' });
    await typeCity('Madrid norte');
    service.update.mockReturnValue(throwError(() => new AppError('Offline', 'NETWORK_ERROR')));
    await submitForm();
    expect(hasChanges()).toBe(true);
  });

  it('moves the church to the trash after the confirmation, and goes to the list', async () => {
    await setUp({ id: '1' });
    service.moveToTrash.mockReturnValue(of(undefined));
    button('Move to trash')!.click();
    await fixture.whenStable();
    expect(dialog().open).toBe(true);
    expect(service.moveToTrash).not.toHaveBeenCalled();

    await moveToTrash();
    expect(service.moveToTrash).toHaveBeenCalledWith('1');
    expect(success).toHaveBeenCalledWith('Church in Madrid was moved to the trash.');
    expect(navigate).toHaveBeenCalledWith(['/dashboard/churches']);
  });

  it('explains in the confirmation why the church could not be moved', async () => {
    await setUp({ id: '1' });
    const failure = new AppError('Offline', 'NETWORK_ERROR');
    service.moveToTrash.mockReturnValue(throwError(() => failure));
    await moveToTrash();
    expect(dialog().open).toBe(true);
    expect(dialog().querySelector('[role=alert]')!.textContent).toContain("didn't work");
    expect(failure.isHandled).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('goes to the list too when someone else had already removed it', async () => {
    await setUp({ id: '1' });
    await typeCity('Madrid norte');
    service.moveToTrash.mockReturnValue(
      throwError(() => new AppError('Not found', 'RESOURCE_NOT_FOUND')),
    );
    await moveToTrash();
    expect(info).toHaveBeenCalledWith('Someone else had already removed Church in Madrid.');
    expect(hasChanges()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/dashboard/churches']);
  });

  it('lets contributors read the church, but not change it', async () => {
    await setUp({ id: '1', role: 'contributor' });
    expect(page.querySelector('form')).toBeNull();
    expect(button('Move to trash')).toBeUndefined();
    const text = page.textContent!;
    expect(text).toContain('Spain');
    expect(text).toContain('/churches/madrid');
    expect(text).toContain('Prayer');
    expect(text).toContain('Sunday at 11:00');
    expect(text).toContain('+34 600 000 000');
    expect(text).toContain('Agreed on 1 December 2026');
    expect(page.querySelectorAll('[data-description] p')).toHaveLength(2);
  });

  it('keeps the form and what is typed when a list fails to reload', async () => {
    await setUp({ id: '1' });
    const city = page.querySelector<HTMLInputElement>('#church-city')!;
    city.value = 'Madrid norte';
    city.dispatchEvent(new Event('input'));

    countries.status.set('error');
    meetingTypes.status.set('error');
    await fixture.whenStable();
    expect(page.querySelector('#church-city')).toBe(city);
    expect(city.value).toBe('Madrid norte');
  });

  it('waits for the lists before opening the form', async () => {
    await setUp({ id: '1' });
    fixture.destroy();
    // As httpResource with a default value: it already has [] while it loads
    meetingTypes.value.set([]);
    meetingTypes.status.set('loading');
    fixture = TestBed.createComponent(DashboardChurchPage);
    page = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    expect(page.querySelector('form')).toBeNull();
    expect(page.textContent).toContain('Loading');
  });

  describe('photos', () => {
    const COVER = {
      id: '5',
      url: 'https://images.example/5.webp',
      width: 1920,
      height: 1080,
      translations: [{ languageCode: 'en', altText: 'The front door', caption: null }],
    };

    function photos(): ChurchPhotos {
      return fixture.debugElement.query(By.directive(ChurchPhotos)).componentInstance;
    }

    it('are saved after the church, and then it goes to the list', async () => {
      await setUp({ id: '1' });
      await typeCity('Madrid norte');
      service.update.mockReturnValue(of(MADRID));
      const save = vi.spyOn(photos(), 'save').mockImplementation(async () => {
        expect(service.update).toHaveBeenCalled();
        expect(navigate).not.toHaveBeenCalled();
        return null;
      });
      await submitForm();
      expect(save).toHaveBeenCalledExactlyOnceWith('1');
      expect(navigate).toHaveBeenCalledOnce();
    });

    it('can be chosen for a new church; if one fails, the church is not added twice', async () => {
      await setUp();
      service.create.mockReturnValue(of(MADRID));
      service.update.mockReturnValue(of(MADRID));
      const save = vi
        .spyOn(photos(), 'save')
        .mockResolvedValueOnce('“Dancing” failed.')
        .mockResolvedValueOnce(null);
      fillRequired();
      await submitForm();
      expect(save).toHaveBeenCalledWith('1');
      expect(navigate).not.toHaveBeenCalled();
      expect(success).not.toHaveBeenCalled();
      expect(showError).toHaveBeenCalledExactlyOnceWith(
        'The church was saved, but not all its photos. “Dancing” failed.',
      );
      expect(page.querySelector('h1')!.textContent).toContain('Church in Madrid');

      await typeCity('Madrid norte');
      await submitForm();
      expect(service.create).toHaveBeenCalledOnce();
      expect(service.update.mock.calls[0][0]).toBe('1');
      expect(navigate).toHaveBeenCalledOnce();
    });

    it('cannot be changed while they are saved', async () => {
      await setUp({ id: '1' });
      await typeCity('Madrid norte');
      service.update.mockReturnValue(of(MADRID));
      let finish = (_: string | null): void => undefined;
      vi.spyOn(photos(), 'save').mockReturnValue(new Promise((resolve) => (finish = resolve)));
      await submitForm();
      expect(header()).toContain('Saving…');
      expect(page.querySelector('[inert] app-church-photos')).not.toBeNull();
      // A second press must not save again
      await submitForm();
      expect(service.update).toHaveBeenCalledOnce();

      finish('Failed.');
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
      expect(page.querySelector('[inert]')).toBeNull();
    });

    it('are loaded again when someone else changed them, keeping what is typed', async () => {
      const detail = resource<DashboardChurch>(MADRID);
      await setUp({ id: '1', detail });
      await typeCity('Madrid norte');
      photos().outdated.emit();
      expect(detail.reload).toHaveBeenCalledOnce();

      detail.status.set('error');
      await fixture.whenStable();
      expect(page.querySelector<HTMLInputElement>('#church-city')!.value).toBe('Madrid norte');
    });

    it('are saved also when no field changed', async () => {
      await setUp({ id: '1', detail: resource({ ...MADRID, cover: COVER }) });
      service.update.mockReturnValue(of(MADRID));
      const save = vi.spyOn(photos(), 'save').mockResolvedValue(null);
      button('Delete cover')!.click();
      await fixture.whenStable();
      await submitForm();
      expect(info).not.toHaveBeenCalled();
      expect(save).toHaveBeenCalledOnce();
    });

    it('count as unsaved changes', async () => {
      await setUp({ id: '1' });
      vi.spyOn(photos(), 'hasChanges').mockReturnValue(true);
      expect(hasChanges()).toBe(true);
    });

    it('can be seen by contributors, not changed', async () => {
      await setUp({
        id: '1',
        role: 'contributor',
        detail: resource<DashboardChurch>({ ...MADRID, cover: COVER }),
      });
      expect(page.querySelector('app-church-photos')).toBeNull();
      expect(page.querySelector('img')!.getAttribute('src')).toBe(COVER.url);
      expect(page.textContent).toContain('The front door');
    });
  });

  it('says so when the church is gone', async () => {
    const failure = new AppError('Gone', 'RESOURCE_NOT_FOUND');
    await setUp({ id: '1', detail: resource<unknown>(undefined, failure) });
    expect(page.textContent).toContain("This church isn't here");
    expect(button('Try again')).toBeUndefined();
  });

  it('offers to try again when it could not be loaded', async () => {
    const detail = resource<unknown>(undefined, new AppError('Offline', 'NETWORK_ERROR'));
    await setUp({ id: '1', detail });
    button('Try again')!.click();
    expect(detail.reload).toHaveBeenCalledOnce();
  });
});
