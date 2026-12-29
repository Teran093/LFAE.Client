import { ApplicationRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { appConfig } from '../../../app.config';
import { TrashedChurch } from '../../../core/models/dashboard-church';
import { NotificationService } from '../../../core/services/notification.service';
import { API_BASE_URL } from '../../../core/tokens/api-base-url';
import { DashboardChurchesTrashPage } from './dashboard-churches-trash-page';

const URL = '/api/dashboard/churches/trash';
const NO_CONTENT = { status: 204, statusText: 'No Content' };
const DAY = 24 * 60 * 60 * 1000;

/** A church whose time in the trash ends in this many days (negative: it already has). */
function trashed(id: string, name: string, daysLeft: number): TrashedChurch {
  return {
    id,
    slug: id,
    name,
    city: 'Madrid',
    country: { code: 'ES', name: 'Spain' },
    deletedAt: '2026-12-20T10:00:00Z',
    deletedByName: 'Ana',
    // A minute less, so the time the test takes doesn't change the count
    purgeAt: new Date(Date.now() + daysLeft * DAY - 60_000).toISOString(),
  };
}

const LATE = trashed('late', 'Church in Gijón', -2);
const TOMORROW = trashed('tomorrow', 'Church in Madrid', 1);
const LATER = trashed('later', 'Church in Milan', 40);
const CHURCHES = [LATE, TOMORROW, LATER];

describe('DashboardChurchesTrashPage', () => {
  let fixture: ComponentFixture<DashboardChurchesTrashPage>;
  let page: HTMLElement;
  let backend: HttpTestingController;
  const success = vi.fn();

  function create(): void {
    fixture = TestBed.createComponent(DashboardChurchesTrashPage);
    page = fixture.nativeElement as HTMLElement;
    document.body.append(page);
    fixture.detectChanges();
  }

  /** The page with its list still loading. */
  function open(): void {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '' },
        { provide: NotificationService, useValue: { success } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    create();
  }

  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
    fixture.detectChanges();
  }

  async function setUp(list = CHURCHES): Promise<void> {
    open();
    backend.expectOne(URL).flush(list);
    await settle();
  }

  /** Lets an answered write finish, without waiting for the reload it starts. */
  async function afterWrite(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  }

  async function answerReload(list: TrashedChurch[]): Promise<void> {
    backend.expectOne({ method: 'GET', url: URL }).flush(list);
    await settle();
  }

  function text(element: Element | null | undefined): string {
    return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  function rows(): string[] {
    return [...page.querySelectorAll('[data-trashed]')].map(text);
  }

  function button(label: string): HTMLButtonElement {
    return [...page.querySelectorAll('button')].find((b) => text(b) === label)!;
  }

  function dialog(): HTMLDialogElement {
    return page.querySelector('dialog')!;
  }

  function confirm(): void {
    dialog().querySelector<HTMLButtonElement>('.dash-button-danger')!.click();
    TestBed.tick();
  }

  beforeEach(() => {
    success.mockClear();
    // jsdom has no showModal() or close(): just toggle the open attribute
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.open = false;
    };
  });

  afterEach(() => {
    page.remove();
    backend.verify();
  });

  it('lists the churches in the order of the API, with who moved them and when', async () => {
    await setUp();
    expect(rows()).toHaveLength(3);
    expect(rows()[1]).toContain('Church in Madrid');
    expect(rows()[1]).toContain('Madrid, Spain');
    expect(rows()[1]).toContain('Moved here by Ana on 20 Dec 2026');
  });

  it('leaves out who moved it when nobody knows', async () => {
    await setUp([{ ...LATER, deletedByName: null }]);
    expect(rows()[0]).toContain('Moved here on 20 Dec 2026');
  });

  it('counts the days left, also when they are over but the clean-up has not passed', async () => {
    await setUp();
    expect(rows()[0]).toContain('Deleted at the next clean-up');
    expect(rows()[1]).toMatch(/\b1 day left/);
    expect(rows()[2]).toContain('40 days left');
  });

  it('restores a church: it leaves the list at once and the focus goes to the title', async () => {
    await setUp();
    button('Restore Church in Madrid').click();
    TestBed.tick();
    // A second click while it runs sends nothing: expectOne would find two
    button('Restoring… Church in Madrid').click();
    backend.expectOne({ method: 'POST', url: `${URL}/tomorrow/restore` }).flush(null, NO_CONTENT);
    await afterWrite();

    expect(rows()).toHaveLength(2);
    expect(success).toHaveBeenCalledWith('Church in Madrid is back on the website.');
    expect(document.activeElement).toBe(page.querySelector('h1'));
    await answerReload([LATE, LATER]);
    expect(rows()).toHaveLength(2);
  });

  it('shows a restored church again when it comes back to the trash', async () => {
    await setUp();
    button('Restore Church in Madrid').click();
    TestBed.tick();
    backend.expectOne(`${URL}/tomorrow/restore`).flush(null, NO_CONTENT);
    await afterWrite();
    expect(rows()).toHaveLength(2);

    await answerReload(structuredClone(CHURCHES));
    expect(rows()).toHaveLength(3);
  });

  it('deletes a church for good only after confirming', async () => {
    await setUp();
    button('Delete for good Church in Milan').click();
    TestBed.tick();
    expect(dialog().open).toBe(true);
    expect(text(dialog().querySelector('h2'))).toBe('Delete Church in Milan for good?');

    confirm();
    backend.expectOne({ method: 'DELETE', url: `${URL}/later` }).flush(null, NO_CONTENT);
    await afterWrite();

    expect(dialog().open).toBe(false);
    expect(rows()).toHaveLength(2);
    expect(success).toHaveBeenCalledWith('Church in Milan was deleted for good.');
    expect(document.activeElement).toBe(page.querySelector('h1'));
    await answerReload([LATE, TOMORROW]);
  });

  it('explains a failed restore and keeps the church', async () => {
    await setUp();
    button('Restore Church in Madrid').click();
    TestBed.tick();
    backend
      .expectOne(`${URL}/tomorrow/restore`)
      .flush(null, { status: 500, statusText: 'Server error' });
    await afterWrite();

    expect(text(page.querySelector('[data-error]'))).toContain(
      "Church in Madrid couldn't be restored.",
    );
    expect(rows()).toHaveLength(3);
    expect(button('Restore Church in Madrid')).toBeDefined();
  });

  it('explains a failed deletion inside the confirmation', async () => {
    await setUp();
    button('Delete for good Church in Milan').click();
    TestBed.tick();
    confirm();
    backend.expectOne(`${URL}/later`).flush(null, { status: 500, statusText: 'Server error' });
    await afterWrite();

    expect(dialog().open).toBe(true);
    expect(text(dialog().querySelector('[role=alert]'))).toContain("That didn't work.");
    expect(rows()).toHaveLength(3);
  });

  it.each(['restore', 'delete'])(
    'says so when someone else took it out first, on %s',
    async (action) => {
      await setUp();
      if (action === 'restore') {
        button('Restore Church in Madrid').click();
        TestBed.tick();
      } else {
        button('Delete for good Church in Madrid').click();
        TestBed.tick();
        confirm();
      }
      backend
        .expectOne((request) => request.url.startsWith(`${URL}/tomorrow`))
        .flush({ code: 'RESOURCE_NOT_FOUND' }, { status: 404, statusText: 'Not Found' });
      await afterWrite();

      expect(dialog().open).toBe(false);
      expect(text(page.querySelector('[data-error]'))).toContain(
        'Church in Madrid was no longer in the trash',
      );
      expect(document.activeElement).toBe(page.querySelector('h1'));
      await answerReload([LATE, LATER]);
      expect(rows()).toHaveLength(2);
    },
  );

  it('says so when the trash is empty', async () => {
    await setUp([]);
    expect(page.textContent).toContain('The trash is empty');
  });

  it('says it is loading, then explains a failure and tries again', async () => {
    open();
    expect(page.textContent).toContain('Loading the trash…');
    backend.expectOne(URL).flush(null, { status: 500, statusText: 'Server error' });
    await settle();
    expect(page.textContent).toContain("The trash couldn't be loaded.");

    button('Try again').click();
    TestBed.tick();
    await answerReload(CHURCHES);
    expect(rows()).toHaveLength(3);
  });

  it('refreshes the list every time it opens', async () => {
    await setUp();
    page.remove();
    create();
    expect(rows()).toHaveLength(3);
    await answerReload([LATER]);
    expect(rows()).toHaveLength(1);
  });
});
