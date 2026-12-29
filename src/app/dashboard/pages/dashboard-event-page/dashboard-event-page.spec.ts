import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { UserRole } from '../../../core/models/current-user';
import { DashboardEvent } from '../../../core/models/dashboard-event';
import { AuthService } from '../../../core/services/auth.service';
import { CountryService } from '../../../core/services/country.service';
import { DashboardChurchService } from '../../../core/services/dashboard-church.service';
import { DashboardEventService } from '../../../core/services/dashboard-event.service';
import { EventCoverService } from '../../../core/services/event-cover.service';
import { LanguageService } from '../../../core/services/language.service';
import { NotificationService } from '../../../core/services/notification.service';
import { UnsavedChangesService } from '../../../core/services/unsaved-changes.service';
import { EventCover } from '../../components/event-cover/event-cover';
import { DashboardEventPage } from './dashboard-event-page';

const DRAFT: DashboardEvent = {
  id: '1',
  published: false,
  slug: 'youth-day',
  startDate: '2099-12-05',
  endDate: null,
  startTime: null,
  endTime: null,
  churchId: 'c1',
  place: null,
  registration: 'not_needed',
  registrationUrl: null,
  translations: [
    { languageCode: 'en', title: 'Youth day', summary: null, description: null, city: null },
  ],
  cover: null,
  createdAt: '2026-12-20T10:00:00Z',
  updatedAt: '2026-12-20T10:00:00Z',
  version: 3,
};

/** Just the parts of httpResource the page reads. */
function resource(value: unknown, error?: unknown) {
  return {
    status: () => (error ? 'error' : value === undefined ? 'idle' : 'resolved'),
    hasValue: () => !error && value !== undefined,
    value: () => value,
    isLoading: () => false,
    error: () => error,
    reload: vi.fn(),
  };
}

describe('DashboardEventPage', () => {
  beforeAll(() => {
    // jsdom may lack them: just toggle the open attribute
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  let fixture: ComponentFixture<DashboardEventPage>;
  let page: HTMLElement;
  let hasChanges: () => boolean;
  let service: Record<
    'create' | 'update' | 'setPublished' | 'moveToTrash',
    ReturnType<typeof vi.fn>
  >;
  let cover: { isChanged: boolean; save: ReturnType<typeof vi.fn> };
  let notify: Record<'success' | 'info' | 'showError' | 'dismiss', ReturnType<typeof vi.fn>>;
  let navigate: ReturnType<typeof vi.spyOn>;

  async function setUp(
    event?: DashboardEvent,
    failure?: unknown,
    role: UserRole = 'editor',
  ): Promise<void> {
    service = {
      create: vi.fn(),
      update: vi.fn(),
      setPublished: vi.fn().mockReturnValue(of(null)),
      moveToTrash: vi.fn().mockReturnValue(of(null)),
    };
    notify = {
      success: vi.fn(),
      info: vi.fn().mockReturnValue(6),
      showError: vi.fn().mockReturnValue(5),
      dismiss: vi.fn(),
    };
    const id = event || failure ? '1' : null;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => id } } } },
        {
          provide: DashboardEventService,
          useValue: {
            ...service,
            detailResource: () => resource(event, failure),
            slugSuggestionResource: () => resource(undefined),
          },
        },
        {
          provide: DashboardChurchService,
          useValue: {
            churches: resource([{ id: 'c1', name: 'Church in Madrid', city: 'Madrid' }]),
          },
        },
        {
          provide: CountryService,
          useValue: { countries: resource([{ code: 'ES', name: 'Spain', translations: [] }]) },
        },
        {
          provide: LanguageService,
          useValue: {
            languages: resource([{ code: 'en', name: 'English', active: true, isDefault: true }]),
          },
        },
        { provide: AuthService, useValue: { user: signal({ id: '1', role }) } },
        { provide: EventCoverService, useValue: {} },
        { provide: NotificationService, useValue: notify },
        {
          provide: UnsavedChangesService,
          useValue: { watch: (check: () => boolean) => (hasChanges = check) },
        },
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(DashboardEventPage);
    page = fixture.nativeElement as HTMLElement;
    document.body.append(page);
    await fixture.whenStable();
    // The cover itself is tested in event-cover.spec.ts
    const editor = fixture.debugElement.query(By.directive(EventCover))?.componentInstance;
    cover = { isChanged: false, save: vi.fn().mockResolvedValue(null) };
    if (editor) {
      editor.save = cover.save;
      editor.hasChanges = () => cover.isChanged;
    }
  }

  afterEach(() => page.remove());

  async function press(text: string): Promise<void> {
    [...page.querySelectorAll('button')].find((b) => b.textContent!.trim() === text)!.click();
    await fixture.whenStable();
  }

  async function type(id: string, value: string): Promise<void> {
    const field = page.querySelector<HTMLInputElement>(`#event-${id}`)!;
    field.value = value;
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('change', { bubbles: true }));
    await fixture.whenStable();
  }

  it('adds an event as a draft, and goes on to its page, where it is published', async () => {
    await setUp();
    expect(page.querySelector('h1')!.textContent).toContain('New event');
    expect(page.textContent).not.toContain('Publish');
    await type('start-date', '05/12/2099');
    await type('church', 'c1');
    await type('title-en', 'Youth day');
    await type('slug', 'youth-day');
    expect(hasChanges()).toBe(true);
    service.create.mockReturnValue(of(DRAFT));
    navigate.mockImplementation(async () => {
      expect(hasChanges()).toBe(false);
      return true;
    });
    await press('Add event');
    expect(notify.success).toHaveBeenCalledWith('Youth day was added as a draft.');
    expect(navigate).toHaveBeenCalledWith(['/dashboard/events', '1'], { replaceUrl: true });
  });

  it('stays on the page after saving', async () => {
    await setUp(DRAFT);
    await type('title-en', 'Youth weekend');
    const [english] = DRAFT.translations;
    service.update.mockReturnValue(
      of({ ...DRAFT, version: 4, translations: [{ ...english, title: 'Youth weekend' }] }),
    );
    await press('Save event');
    expect(notify.success).toHaveBeenCalledWith('Youth weekend was saved.');
    expect(page.querySelector('h1')!.textContent).toContain('Youth weekend');
    expect(navigate).not.toHaveBeenCalled();
    expect(hasChanges()).toBe(false);
  });

  it('saves the cover after the event; if it fails, the event is not added twice', async () => {
    await setUp();
    await type('start-date', '05/12/2099');
    await type('church', 'c1');
    await type('title-en', 'Youth day');
    await type('slug', 'youth-day');
    service.create.mockReturnValue(of(DRAFT));
    service.update.mockReturnValue(of(DRAFT));
    cover.save.mockResolvedValueOnce('Try again later.');
    await press('Add event');
    expect(cover.save).toHaveBeenCalledWith('1');
    expect(notify.showError).toHaveBeenCalledWith(
      'The event was saved, but not its cover. Try again later.',
    );
    expect(navigate).not.toHaveBeenCalled();

    await type('title-en', 'Youth weekend');
    await press('Save event');
    expect(service.create).toHaveBeenCalledOnce();
    expect(service.update).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith(['/dashboard/events', '1'], { replaceUrl: true });
  });

  it('counts a changed cover as something to save, also before publishing', async () => {
    await setUp(DRAFT);
    cover.isChanged = true;
    expect(hasChanges()).toBe(true);
    await press('Publish');
    expect(service.setPublished).not.toHaveBeenCalled();
  });

  it('moves the event to the trash after the confirmation, and goes to the list', async () => {
    await setUp(DRAFT);
    await type('title-en', 'Not saved');
    await press('Move to trash');
    const dialog = page.querySelector('app-move-to-trash-dialog')!;
    expect(dialog.querySelector('h2')!.textContent).toBe('Move Youth day to the trash?');
    dialog.querySelector<HTMLButtonElement>('.dash-button-danger')!.click();
    await fixture.whenStable();
    expect(service.moveToTrash).toHaveBeenCalledExactlyOnceWith('1');
    expect(notify.success).toHaveBeenCalledWith('Youth day was moved to the trash.');
    expect(navigate).toHaveBeenCalledWith(['/dashboard/events']);
    expect(hasChanges()).toBe(false);
  });

  it('does not offer the trash to contributors, nor for a new event', async () => {
    await setUp(DRAFT, undefined, 'contributor');
    expect(page.textContent).not.toContain('Move to trash');
    TestBed.resetTestingModule();
    page.remove();
    await setUp();
    expect(page.textContent).not.toContain('Move to trash');
  });

  it('publishes a draft, and takes it off again', async () => {
    await setUp(DRAFT);
    await press('Publish');
    expect(service.setPublished).toHaveBeenLastCalledWith('1', true);
    expect(notify.success).toHaveBeenLastCalledWith('Youth day is now on the website.');
    await press('Take off the website');
    expect(service.setPublished).toHaveBeenLastCalledWith('1', false);
    expect(notify.success).toHaveBeenLastCalledWith('Youth day is no longer on the website.');
  });

  it('asks to save first: what is published is what was saved', async () => {
    await setUp(DRAFT);
    await type('title-en', 'Youth weekend');
    await press('Publish');
    expect(service.setPublished).not.toHaveBeenCalled();
    expect(notify.info).toHaveBeenCalledWith('Save your changes first, then publish the event.');
  });

  it.each([
    ['RESOURCE_NOT_FOUND', 'to the trash'],
    ['NETWORK_ERROR', "couldn't be changed"],
  ])('says why it could not be published: %s', async (code, message) => {
    await setUp(DRAFT);
    service.setPublished.mockReturnValue(throwError(() => new AppError('No', code)));
    await press('Publish');
    expect(notify.showError).toHaveBeenCalledWith(expect.stringContaining(message));
    expect(page.textContent).toContain('Draft');
  });

  it('does not offer to publish an event that is over', async () => {
    await setUp({ ...DRAFT, startDate: '2020-01-01' });
    expect(page.textContent).toContain('This event is over');
    expect([...page.querySelectorAll('button')].map((b) => b.textContent!.trim())).not.toContain(
      'Publish',
    );
  });

  it('says so when the event is gone, or could not be loaded', async () => {
    await setUp(undefined, new AppError('Gone', 'RESOURCE_NOT_FOUND'));
    expect(page.textContent).toContain("This event isn't here");

    TestBed.resetTestingModule();
    page.remove();
    await setUp(undefined, new AppError('Offline', 'NETWORK_ERROR'));
    expect(page.querySelector('[role=alert]')!.textContent).toContain("couldn't be loaded");
  });
});
