import { ApplicationRef, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { appConfig } from '../../../app.config';
import { UserRole } from '../../../core/models/current-user';
import { Language } from '../../../core/models/language';
import { MeetingTypeSummary } from '../../../core/models/meeting-type';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { API_BASE_URL } from '../../../core/tokens/api-base-url';
import { DashboardMeetingTypesPage } from './dashboard-meeting-types-page';

const URL = '/api/dashboard/meeting-types';
const NO_CONTENT = { status: 204, statusText: 'No Content' };
const LANGUAGES: Language[] = [
  { code: 'en', name: 'English', active: true, isDefault: true },
  { code: 'es', name: 'Spanish', active: true, isDefault: false },
  { code: 'fr', name: 'French', active: false, isDefault: false },
];
const BIBLE: MeetingTypeSummary = { id: '1', name: 'Bible study', churchCount: 0 };
const PRAYER: MeetingTypeSummary = { id: '2', name: 'Prayer', churchCount: 1 };
const YOUTH: MeetingTypeSummary = { id: '3', name: 'Youth', churchCount: 2 };
const TYPES = [BIBLE, PRAYER, YOUTH];
const MADRID = { id: '9', name: 'Church in Madrid', city: 'Madrid' };
const PRAYER_DETAIL = {
  id: '2',
  translations: [
    { languageCode: 'en', name: 'Prayer' },
    { languageCode: 'fr', name: 'Prière' },
  ],
  usedBy: [MADRID],
};

describe('DashboardMeetingTypesPage', () => {
  let fixture: ComponentFixture<DashboardMeetingTypesPage>;
  let page: HTMLElement;
  let backend: HttpTestingController;
  const success = vi.fn();

  beforeAll(() => {
    // jsdom has no showModal() or close(): just toggle the open attribute
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  });

  /** The page with its lists still loading. */
  function open(role: UserRole): void {
    success.mockClear();
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '' },
        { provide: AuthService, useValue: { user: signal({ id: '1', role }) } },
        { provide: NotificationService, useValue: { success } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    create();
  }

  function create(): void {
    fixture = TestBed.createComponent(DashboardMeetingTypesPage);
    page = fixture.nativeElement as HTMLElement;
    document.body.append(page);
    fixture.detectChanges();
  }

  async function setUp(role: UserRole = 'owner', types = TYPES): Promise<void> {
    open(role);
    backend.expectOne('/api/languages?onlyActives=false').flush(LANGUAGES);
    backend.expectOne(URL).flush(types);
    await settle();
  }

  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
    fixture.detectChanges();
  }

  /** Lets an answered write finish, without waiting for the reload it starts. */
  async function afterWrite(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  }

  async function answer(url: string, body: object): Promise<void> {
    backend.expectOne({ method: 'GET', url }).flush(body);
    await settle();
  }

  function text(element: Element | null | undefined): string {
    return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  function rows(): string[] {
    return [...page.querySelectorAll('[data-type]')].map(text);
  }

  function button(label: string, inside: ParentNode = page): HTMLButtonElement | undefined {
    return [...inside.querySelectorAll('button')].find((b) => text(b) === label);
  }

  function press(label: string, inside: ParentNode = page): void {
    button(label, inside)!.click();
    TestBed.tick();
  }

  function dialog(name: 'confirm' | 'meeting-type-form' | 'meeting-type-churches') {
    return page.querySelector<HTMLDialogElement>(`app-${name}-dialog dialog`)!;
  }

  function churches(): HTMLDialogElement {
    return dialog('meeting-type-churches');
  }

  function chooseReplacement(id: string): void {
    const select = churches().querySelector('select')!;
    select.value = id;
    select.dispatchEvent(new Event('input'));
    select.dispatchEvent(new Event('change'));
    TestBed.tick();
  }

  afterEach(() => {
    page.remove();
    backend.verify();
  });

  it('lists the types with how many churches use them', async () => {
    await setUp();
    expect(rows()[0]).toMatch(/^Bible study ?No churches/);
    expect(rows()[1]).toMatch(/^Prayer ?1 church /);
    expect(rows()[2]).toMatch(/^Youth ?2 churches /);
  });

  it.each<[UserRole, boolean, boolean]>([
    ['owner', true, true],
    ['editor', true, false],
    ['contributor', false, false],
  ])('lets the role %s: add %s, change %s', async (role, canAdd, canChange) => {
    await setUp(role);
    expect(page.querySelector('.dash-head button') !== null).toBe(canAdd);
    expect(button('Edit Prayer') !== undefined).toBe(canChange);
    expect(button('Delete Prayer') !== undefined).toBe(canChange);
  });

  it('shows everyone the churches that use a type, without the replacement', async () => {
    await setUp('contributor');
    press('1 church with Prayer');
    await answer(`${URL}/2`, PRAYER_DETAIL);
    expect(churches().open).toBe(true);
    expect(text(churches().querySelector('h2'))).toBe('Churches with Prayer');
    expect(text(churches())).toContain('Church in Madrid');
    expect(churches().querySelector('select')).toBeNull();
  });

  it('edits the names, also those of inactive languages', async () => {
    await setUp();
    press('Edit Prayer');
    expect(dialog('meeting-type-form').open).toBe(true);
    await answer(`${URL}/2`, PRAYER_DETAIL);
    const inputs = [...dialog('meeting-type-form').querySelectorAll('input')];
    expect(inputs.map((i) => i.value)).toEqual(['Prayer', '', 'Prière']);
  });

  describe('deleting a type nobody uses', () => {
    async function confirm(status = NO_CONTENT, body: object | null = null): Promise<void> {
      press('Delete Bible study');
      expect(dialog('confirm').open).toBe(true);
      press('Delete', dialog('confirm'));
      backend.expectOne({ method: 'DELETE', url: `${URL}/1` }).flush(body, status);
      await afterWrite();
    }

    it('asks first, then deletes it and moves the focus to the title', async () => {
      await setUp();
      await confirm();
      expect(dialog('confirm').open).toBe(false);
      expect(success).toHaveBeenCalledWith('Bible study was deleted.');
      expect(document.activeElement).toBe(page.querySelector('h1'));
      await answer(URL, [PRAYER, YOUTH]);
      expect(rows()).toHaveLength(2);
    });

    it('offers the replacement when a church has started using it', async () => {
      await setUp();
      await confirm({ status: 409, statusText: 'Conflict' }, { code: 'MEETING_TYPE_IN_USE' });
      expect(dialog('confirm').open).toBe(false);
      expect(churches().open).toBe(true);
      expect(text(churches().querySelector('h2'))).toBe('Replace Bible study');
      backend.expectOne(`${URL}/1`).flush({ id: '1', translations: [], usedBy: [MADRID] });
      await answer(URL, TYPES);
      expect(text(churches())).toContain('Church in Madrid');
    });

    it.each([
      [404, 'RESOURCE_NOT_FOUND', 'Someone has already deleted'],
      [500, 'INTERNAL_ERROR', "That didn't work"],
    ])('explains a %s in the confirmation', async (status, code, message) => {
      await setUp();
      await confirm({ status, statusText: 'Error' }, { code });
      expect(dialog('confirm').open).toBe(true);
      expect(text(dialog('confirm').querySelector('[role=alert]'))).toContain(message);
      await answer(URL, TYPES);
    });
  });

  describe('deleting a type in use', () => {
    async function openReplacement(types = TYPES): Promise<void> {
      await setUp('owner', types);
      press('Delete Prayer');
      await answer(`${URL}/2`, PRAYER_DETAIL);
    }

    it('shows its churches and moves their meetings to another type', async () => {
      await openReplacement();
      expect(dialog('confirm').open).toBe(false);
      expect(text(churches())).toContain('Church in Madrid');
      const options = [...churches().querySelectorAll('option')].map(text);
      expect(options).toEqual(['Choose a meeting type', 'Bible study', 'Youth']);

      chooseReplacement('3');
      press('Replace and delete', churches());
      const request = backend.expectOne({ method: 'POST', url: `${URL}/2/replace` });
      expect(request.request.body).toEqual({ replacementId: '3' });
      request.flush(null, NO_CONTENT);
      await afterWrite();

      expect(churches().open).toBe(false);
      expect(success).toHaveBeenCalledWith('Prayer was replaced with Youth and deleted.');
      expect(document.activeElement).toBe(page.querySelector('h1'));
      await answer(URL, [BIBLE, YOUTH]);
    });

    it('asks for the replacement', async () => {
      await openReplacement();
      press('Replace and delete', churches());
      await settle();
      const select = churches().querySelector('select')!;
      expect(text(churches().querySelector('#replacement-error'))).toBe('Choose a meeting type.');
      expect(select.getAttribute('aria-invalid')).toBe('true');
      expect(document.activeElement).toBe(select);
    });

    it('explains why it could not be replaced', async () => {
      await openReplacement();
      chooseReplacement('3');
      press('Replace and delete', churches());
      backend
        .expectOne(`${URL}/2/replace`)
        .flush({ code: 'UNKNOWN_MEETING_TYPE' }, { status: 400, statusText: 'Bad Request' });
      await afterWrite();
      expect(churches().open).toBe(true);
      expect(text(churches().querySelector('[data-replace-error]'))).toContain('no longer exists');
      await answer(URL, [BIBLE, PRAYER]);
      expect(churches().querySelector('select')!.value).toBe('');
    });

    it('says to add another type when it is the only one', async () => {
      await openReplacement([PRAYER]);
      expect(churches().querySelector('select')).toBeNull();
      expect(text(churches())).toContain('Add another meeting type first');
    });
  });

  it('says so when there are no types yet', async () => {
    await setUp('owner', []);
    expect(page.textContent).toContain('No meeting types yet');
  });

  it('says it is loading, then explains a failure and tries again', async () => {
    open('contributor');
    backend.expectOne('/api/languages?onlyActives=false').flush(LANGUAGES);
    expect(page.textContent).toContain('Loading meeting types…');
    backend.expectOne(URL).flush(null, { status: 500, statusText: 'Server error' });
    await settle();
    expect(page.textContent).toContain("The meeting types couldn't be loaded.");
    press('Try again');
    await answer(URL, TYPES);
    expect(rows()).toHaveLength(3);
  });

  it('refreshes the list every time it opens', async () => {
    await setUp();
    page.remove();
    create();
    expect(rows()).toHaveLength(3);
    await answer(URL, [BIBLE]);
    expect(rows()).toHaveLength(1);
  });
});
