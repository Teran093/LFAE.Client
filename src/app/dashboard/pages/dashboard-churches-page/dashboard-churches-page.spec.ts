import { ApplicationRef, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { appConfig } from '../../../app.config';
import { UserRole } from '../../../core/models/current-user';
import { DashboardChurchSummary } from '../../../core/models/dashboard-church';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { API_BASE_URL } from '../../../core/tokens/api-base-url';
import { DashboardChurchesPage } from './dashboard-churches-page';

const URL = '/api/dashboard/churches';
const SPAIN = { code: 'ES', name: 'Spain' };
const PORTUGAL = { code: 'PT', name: 'Portugal' };

function church(
  slug: string,
  name: string,
  city: string,
  country = SPAIN,
  changes: Partial<DashboardChurchSummary> = {},
): DashboardChurchSummary {
  return {
    id: `id-${slug}`,
    slug,
    type: 'church',
    name,
    city,
    localizedCity: null,
    country,
    updatedAt: '2026-12-20T10:00:00Z',
    ...changes,
  };
}

// In the order the API sends them: by country, then by city
const CHURCHES = [
  church('lisbon', 'Church in Lisbon', 'Lisboa', PORTUGAL, { localizedCity: 'Lisbon' }),
  church('torres-vedras', 'CODE', 'Torres Vedras', PORTUGAL, { type: 'mission_center' }),
  church('gijon', 'Church in Gijón', 'Gijón'),
  church('madrid', 'Church in Madrid', 'Madrid'),
];

describe('DashboardChurchesPage', () => {
  let fixture: ComponentFixture<DashboardChurchesPage>;
  let page: HTMLElement;
  let backend: HttpTestingController;

  beforeAll(() => {
    // jsdom has no showModal() or close(): just toggle the open attribute
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  /** The page as this role sees it, with its list still loading. */
  function open(role: UserRole): void {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '' },
        { provide: AuthService, useValue: { user: signal({ id: '1', role }) } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    create();
  }

  function create(): void {
    fixture = TestBed.createComponent(DashboardChurchesPage);
    page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  async function setUp(role: UserRole = 'editor', list = CHURCHES): Promise<void> {
    open(role);
    backend.expectOne(URL).flush(list);
    await settle();
  }

  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
    fixture.detectChanges();
  }

  function rows(): string[] {
    return [...page.querySelectorAll('[data-church]')].map((row) =>
      row.textContent!.replace(/\s+/g, ' ').trim(),
    );
  }

  /** The names in the list, in order. */
  function names(): string[] {
    return [...page.querySelectorAll('[data-church] a.text-link')].map((a) =>
      a.textContent!.trim(),
    );
  }

  function link(text: string): HTMLAnchorElement | undefined {
    return [...page.querySelectorAll('a')].find((a) => a.textContent!.trim() === text);
  }

  async function type(text: string): Promise<void> {
    const box = page.querySelector<HTMLInputElement>('#church-search')!;
    box.value = text;
    box.dispatchEvent(new Event('input'));
    await settle();
  }

  function chooseCountry(code: string): void {
    const select = page.querySelector<HTMLSelectElement>('#church-country')!;
    select.value = code;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  async function pickCountry(code: string): Promise<void> {
    chooseCountry(code);
    await settle();
  }

  afterEach(() => backend.verify());

  it('lists the churches in the order of the API, each linking to its page', async () => {
    await setUp();
    expect(names()).toEqual(['Church in Lisbon', 'CODE', 'Church in Gijón', 'Church in Madrid']);
    expect(link('Church in Madrid')!.getAttribute('href')).toBe('/dashboard/churches/id-madrid');
  });

  it('shows the city, also in English where it changes, the country and mission centres', async () => {
    await setUp();
    expect(rows()[0]).toContain('Lisboa / Lisbon');
    expect(rows()[0]).toContain('Portugal');
    expect(rows()[0]).not.toContain('Mission centre');
    expect(rows()[1]).toContain('Mission centre');
    expect(rows()[3]).not.toContain('/');
  });

  it('filters by country, offering only those with churches', async () => {
    await setUp();
    const options = [...page.querySelectorAll('#church-country option')];
    expect(options.map((o) => o.textContent!.trim())).toEqual([
      'All countries',
      'Portugal',
      'Spain',
    ]);

    await pickCountry('PT');
    expect(names()).toEqual(['Church in Lisbon', 'CODE']);
    expect(page.querySelector('[role=status]')!.textContent).toContain('Showing 2 of 4 churches');
  });

  it('shows every country again when the chosen one runs out of churches', async () => {
    await setUp();

    // Opened again later: someone moved the Portuguese churches to the trash meanwhile
    create();
    chooseCountry('PT');
    expect(names()).toEqual(['Church in Lisbon', 'CODE']);
    backend.expectOne(URL).flush(CHURCHES.slice(2));
    await settle();
    expect(names()).toEqual(['Church in Gijón', 'Church in Madrid']);
  });

  it('searches names and both forms of the city, ignoring case and accents', async () => {
    await setUp();
    await type(' GIJON ');
    expect(names()).toEqual(['Church in Gijón']);
    await type('lisboa');
    expect(names()).toEqual(['Church in Lisbon']);
    await type('torres');
    expect(names()).toEqual(['CODE']);
  });

  it('says so when nothing matches, and clears the filters', async () => {
    await setUp();
    document.body.append(page);
    await pickCountry('PT');
    await type('madrid');
    expect(names()).toEqual([]);
    expect(page.textContent).toContain('No churches match');

    [...page.querySelectorAll('button')]
      .find((b) => b.textContent!.includes('Show all churches'))!
      .click();
    await settle();
    expect(names()).toHaveLength(4);
    const box = page.querySelector<HTMLInputElement>('#church-search')!;
    expect(box.value).toBe('');
    // The pressed button is gone, so the keyboard focus needs another place
    expect(document.activeElement).toBe(box);
  });

  it.each<[UserRole, boolean, boolean]>([
    ['owner', true, true],
    ['editor', true, false],
    ['contributor', false, false],
  ])('offers the role %s: new church %s, trash %s', async (role, canAdd, canSeeTrash) => {
    await setUp(role);
    expect(link('New church')?.getAttribute('href')).toBe(
      canAdd ? '/dashboard/churches/new' : undefined,
    );
    expect(link('Trash')?.getAttribute('href')).toBe(
      canSeeTrash ? '/dashboard/churches/trash' : undefined,
    );
  });

  it.each<[UserRole, string | undefined]>([
    ['owner', '/dashboard/churches/id-madrid'],
    ['editor', '/dashboard/churches/id-madrid'],
    ['contributor', undefined],
  ])('gives the role %s this edit button on a church: %s', async (role, href) => {
    await setUp(role);
    expect(link('Edit Church in Madrid')?.getAttribute('href')).toBe(href);
  });

  describe('moving a church to the trash', () => {
    const MADRID = `${URL}/id-madrid`;

    function button(text: string, inside: ParentNode = page): HTMLButtonElement | undefined {
      return [...inside.querySelectorAll('button')].find((b) => b.textContent!.trim() === text);
    }

    function dialog(): HTMLDialogElement {
      return page.querySelector('dialog')!;
    }

    function toasts(): string[] {
      return TestBed.inject(NotificationService)
        .toasts()
        .map(({ kind, text }) => `${kind}: ${text}`);
    }

    /** Presses the icon on Madrid's row, and then the confirmation. */
    async function moveMadrid(): Promise<void> {
      document.body.append(page);
      button('Move Church in Madrid to the trash')!.click();
      await settle();
      button('Move to trash', dialog())!.click();
      TestBed.tick();
    }

    it('is offered to those who can edit', async () => {
      await setUp('contributor');
      expect(button('Move Church in Madrid to the trash')).toBeUndefined();
    });

    it('asks first, naming the church', async () => {
      await setUp();
      button('Move Church in Madrid to the trash')!.click();
      await settle();
      expect(dialog().open).toBe(true);
      expect(dialog().querySelector('h2')!.textContent).toBe('Move Church in Madrid to the trash?');
      backend.expectNone(MADRID);
    });

    it('takes it off the list at once, keeping the filters', async () => {
      await setUp();
      await pickCountry('ES');
      await moveMadrid();
      backend.expectOne({ url: MADRID, method: 'DELETE' }).flush(null);
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
      // The list is still loading again
      expect(names()).toEqual(['Church in Gijón']);
      expect(dialog().open).toBe(false);
      expect(toasts()).toEqual(['success: Church in Madrid was moved to the trash.']);
      // The pressed button is gone, so the keyboard focus needs another place
      expect(document.activeElement).toBe(page.querySelector('h1'));

      backend.expectOne(URL).flush(CHURCHES.slice(0, 3));
      await settle();
      expect(names()).toEqual(['Church in Gijón']);
    });

    it('shows it again when someone restored it and the list loads again', async () => {
      await setUp();
      // What the dialog says once the church is in the trash
      fixture.componentInstance['onMovedToTrash']('id-gijon');
      fixture.detectChanges();
      expect(names()).not.toContain('Church in Gijón');

      fixture.componentInstance['churches'].reload();
      TestBed.tick();
      backend.expectOne(URL).flush(structuredClone(CHURCHES));
      await settle();
      expect(names()).toContain('Church in Gijón');
    });

    it('stays open with the reason when it fails', async () => {
      await setUp();
      await moveMadrid();
      backend.expectOne(MADRID).flush(null, { status: 500, statusText: 'Server error' });
      await settle();
      expect(dialog().open).toBe(true);
      expect(dialog().querySelector('[role=alert]')!.textContent).toContain("didn't work");
      expect(names()).toContain('Church in Madrid');
    });

    it('names the events to come that keep it out of the trash', async () => {
      await setUp();
      await moveMadrid();
      backend
        .expectOne(MADRID)
        .flush({ code: 'CHURCH_HAS_EVENTS' }, { status: 409, statusText: 'Conflict' });
      await new Promise((resolve) => setTimeout(resolve));
      TestBed.tick();
      const id = MADRID.split('/').at(-1);
      backend.expectOne('/api/dashboard/events').flush([
        { title: 'Conference', churchId: id, over: false },
        { title: 'Old retreat', churchId: id, over: true },
        { title: 'Youth day', churchId: 'another', over: false },
      ]);
      await settle();
      const alert = dialog().querySelector('[role=alert]')!.textContent!;
      expect(alert).toContain('Conference');
      expect(alert).not.toContain('Old retreat');
      expect(alert).not.toContain('Youth day');
      expect(names()).toContain('Church in Madrid');
    });

    it('takes it off the list too when someone else had removed it', async () => {
      await setUp();
      await moveMadrid();
      backend
        .expectOne(MADRID)
        .flush({ code: 'RESOURCE_NOT_FOUND' }, { status: 404, statusText: 'Not found' });
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
      expect(dialog().open).toBe(false);
      expect(names()).not.toContain('Church in Madrid');
      expect(toasts()).toEqual(['info: Someone else had already removed Church in Madrid.']);
      backend.expectOne(URL).flush(CHURCHES.slice(0, 3));
      await settle();
    });
  });

  it('says so when there are no churches yet, without the filters', async () => {
    await setUp('owner', []);
    expect(page.textContent).toContain('No churches yet');
    expect(page.querySelector('#church-search')).toBeNull();
  });

  it('says it is loading, then explains a failure and tries again', async () => {
    open('editor');
    expect(page.textContent).toContain('Loading churches…');

    backend.expectOne(URL).flush(null, { status: 500, statusText: 'Server error' });
    await settle();
    expect(page.querySelector('[role=alert]')!.textContent).toContain("couldn't be loaded");

    [...page.querySelectorAll('button')].find((b) => b.textContent!.includes('Try again'))!.click();
    TestBed.tick();
    backend.expectOne(URL).flush(CHURCHES);
    await settle();
    expect(names()).toHaveLength(4);
  });

  it('refreshes the list every time it opens, showing the old one meanwhile', async () => {
    await setUp();
    create();
    expect(names()).toHaveLength(4);
    backend.expectOne(URL).flush(CHURCHES.slice(0, 1));
    await settle();
    expect(names()).toEqual(['Church in Lisbon']);
  });
});
