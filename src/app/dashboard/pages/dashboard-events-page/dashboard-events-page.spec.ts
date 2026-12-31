import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { AppError } from '../../../core/errors/app-error';
import { UserRole } from '../../../core/models/current-user';
import { DashboardEventSummary } from '../../../core/models/dashboard-event';
import { AuthService } from '../../../core/services/auth.service';
import { DashboardEventService } from '../../../core/services/dashboard-event.service';
import { NotificationService } from '../../../core/services/notification.service';
import { DashboardEventsPage } from './dashboard-events-page';

function event(id: string, changes: Partial<DashboardEventSummary> = {}): DashboardEventSummary {
  return {
    id,
    slug: id,
    title: id,
    published: true,
    over: false,
    startDate: '2026-12-05',
    endDate: null,
    churchId: null,
    church: null,
    city: 'Lisboa',
    country: { code: 'PT', name: 'Portugal' },
    registration: 'not_needed',
    updatedAt: '2026-12-20T10:00:00Z',
    ...changes,
  };
}

const EVENTS = [
  event('Conference', { endDate: '2026-12-07', registration: 'open' }),
  event('Youth day', { published: false, church: 'Church in Gijón', city: 'Gijón' }),
  event('Old retreat', { over: true }),
];

describe('DashboardEventsPage', () => {
  beforeAll(() => {
    // jsdom may lack them: just toggle the open attribute
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  let fixture: ComponentFixture<DashboardEventsPage>;
  let page: HTMLElement;
  let reload: ReturnType<typeof vi.fn>;
  const success = vi.fn();
  const showError = vi.fn();
  const setPublished = vi.fn();

  async function setUp(
    list: DashboardEventSummary[],
    state: { error?: Error; isLoading?: boolean; role?: UserRole } = {},
  ): Promise<void> {
    reload = vi.fn();
    success.mockClear();
    showError.mockClear();
    setPublished.mockReset().mockReturnValue(of(null));
    const events = {
      hasValue: () => !state.error,
      value: signal(list),
      error: () => state.error,
      status: () => 'resolved',
      isLoading: () => state.isLoading ?? false,
      reload,
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: DashboardEventService,
          useValue: {
            events,
            moveToTrash: () => of(null),
            setPublished,
            duplicate: () => of({ id: 'copy', translations: [{ title: 'Conference' }] }),
          },
        },
        {
          provide: AuthService,
          useValue: { user: signal({ id: '1', role: state.role ?? 'owner' }) },
        },
        { provide: NotificationService, useValue: { success, showError } },
      ],
    });
    fixture = TestBed.createComponent(DashboardEventsPage);
    page = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  function rows(): string[] {
    return [...page.querySelectorAll('[data-event]')].map((row) =>
      row.textContent!.replace(/\s+/g, ' ').trim(),
    );
  }

  function button(text: string): HTMLButtonElement {
    return [...page.querySelectorAll('button')].find((b) =>
      b.textContent!.replace(/\s+/g, ' ').trim().startsWith(text),
    )!;
  }

  async function search(text: string): Promise<void> {
    const box = page.querySelector<HTMLInputElement>('#event-search')!;
    box.value = text;
    box.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('shows the events to come, with their days, place and state', async () => {
    await setUp(EVENTS);
    expect(reload).toHaveBeenCalled();
    expect(rows()).toHaveLength(2);
    expect(rows()[0]).toMatch(/5\s–\s7 December 2026/);
    expect(rows()[0]).toContain('Lisboa, Portugal');
    expect(rows()[0]).toContain('Registration open');
    expect(rows()[0]).toContain('Published');
    expect(rows()[0]).not.toContain('Draft');
    expect(rows()[1]).toContain('Draft');
    expect(rows()[1]).toContain('Church in Gijón');
    expect(page.querySelector('[data-event] a')!.getAttribute('href')).toBe(
      '/dashboard/events/Conference',
    );
  });

  function publishSwitch(title: string): HTMLButtonElement | undefined {
    return [...page.querySelectorAll<HTMLButtonElement>('[role="switch"]')].find((b) =>
      b.textContent!.includes(title),
    );
  }

  it('publishes a draft from the list, and takes an event off the website', async () => {
    await setUp(EVENTS);
    expect(publishSwitch('Youth day')!.getAttribute('aria-checked')).toBe('false');
    publishSwitch('Youth day')!.click();
    await fixture.whenStable();
    expect(setPublished).toHaveBeenLastCalledWith('Youth day', true);
    expect(publishSwitch('Youth day')!.getAttribute('aria-checked')).toBe('true');
    expect(rows()[1]).not.toContain('Draft');
    expect(success).toHaveBeenLastCalledWith('Youth day is now on the website.');

    publishSwitch('Conference')!.click();
    await fixture.whenStable();
    expect(setPublished).toHaveBeenLastCalledWith('Conference', false);
    expect(rows()[0]).toContain('Draft');
    expect(success).toHaveBeenLastCalledWith('Conference is no longer on the website.');
  });

  it('waits for the answer before changing the same event again', async () => {
    await setUp(EVENTS);
    const answer = new Subject<null>();
    setPublished.mockReturnValue(answer);
    publishSwitch('Youth day')!.click();
    publishSwitch('Youth day')!.click();
    await fixture.whenStable();
    expect(setPublished).toHaveBeenCalledTimes(1);
    expect(rows()[1]).toContain('Draft');
    answer.next(null);
    answer.complete();
    await vi.waitFor(() => expect(rows()[1]).toContain('Published'));
  });

  it('says why when it fails, keeps the state and loads the list again', async () => {
    await setUp(EVENTS);
    setPublished.mockReturnValue(throwError(() => new AppError('No', 'RESOURCE_NOT_FOUND')));
    publishSwitch('Youth day')!.click();
    await fixture.whenStable();
    expect(showError).toHaveBeenCalledTimes(1);
    expect(publishSwitch('Youth day')!.getAttribute('aria-checked')).toBe('false');
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('offers no switch once an event is over', async () => {
    await setUp([
      event('Old retreat', { over: true }),
      event('Never out', { over: true, published: false }),
    ]);
    button('Past').click();
    await fixture.whenStable();
    expect(page.querySelector('[role="switch"]')).toBeNull();
    expect(rows()[0]).toContain('Over');
    expect(rows()[0]).not.toContain('Published');
    expect(rows()[1]).toContain('Draft');
  });

  it('moves an event to the trash: it leaves the list and the focus goes to the title', async () => {
    await setUp(EVENTS);
    document.body.append(page);
    button('Move Conference to the trash').click();
    await fixture.whenStable();
    page.querySelector<HTMLButtonElement>('.dash-button-danger')!.click();
    await fixture.whenStable();
    expect(success).toHaveBeenLastCalledWith('Conference was moved to the trash.');
    expect(rows()).toHaveLength(1);
    expect(document.activeElement).toBe(page.querySelector('h1'));
    page.remove();
  });

  it('duplicates an event, then opens the copy', async () => {
    await setUp(EVENTS);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    button('Duplicate Conference').click();
    await fixture.whenStable();
    const day = page.querySelector<HTMLInputElement>('#duplicate-start-date')!;
    day.value = '05/12/2027';
    day.dispatchEvent(new Event('input', { bubbles: true }));
    day.dispatchEvent(new Event('change', { bubbles: true }));
    page
      .querySelector('app-duplicate-event-dialog form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledWith(['/dashboard/events', 'copy']);
    expect(success).toHaveBeenLastCalledWith('This is the copy of Conference. It is a draft.');
  });

  it('offers what each role can do', async () => {
    await setUp(EVENTS, { role: 'contributor' });
    expect(button('Duplicate Conference')).toBeDefined();
    expect(button('Move Conference to the trash')).toBeUndefined();
    expect(page.querySelector('a[href="/dashboard/events/trash"]')).toBeNull();
    TestBed.resetTestingModule();
    await setUp(EVENTS, { role: 'editor' });
    expect(button('Move Conference to the trash')).toBeDefined();
    expect(page.querySelector('a[href="/dashboard/events/trash"]')).toBeNull();
    TestBed.resetTestingModule();
    await setUp(EVENTS, { role: 'owner' });
    expect(page.querySelector('a[href="/dashboard/events/trash"]')).not.toBeNull();
  });

  it('keeps the past ones apart', async () => {
    await setUp(EVENTS);
    button('Past').click();
    await fixture.whenStable();
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toContain('Old retreat');
  });

  it('finds an event by its title, city or church, without accents', async () => {
    await setUp(EVENTS);
    await search('gijon');
    expect(rows()).toHaveLength(1);
    await search('nothing');
    expect(page.textContent).toContain('No events match');
    button('Clear the search').click();
    await fixture.whenStable();
    expect(rows()).toHaveLength(2);
  });

  it('says so when there is nothing to come', async () => {
    await setUp([event('Old retreat', { over: true })]);
    expect(page.textContent).toContain('No upcoming events');
  });

  it('says so when there are none, while loading and after an error', async () => {
    await setUp([]);
    expect(page.textContent).toContain('No events yet');

    TestBed.resetTestingModule();
    await setUp([], { isLoading: true });
    expect(page.textContent).toContain('Loading events');

    TestBed.resetTestingModule();
    await setUp([], { error: new Error() });
    button('Try again').click();
    expect(reload).toHaveBeenCalledTimes(2);
  });
});
