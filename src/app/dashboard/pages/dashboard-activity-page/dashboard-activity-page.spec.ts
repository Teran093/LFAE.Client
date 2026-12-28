import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DashboardActivityPage } from './dashboard-activity-page';
import { ActivityService } from '../../../core/services/activity.service';
import { UserService } from '../../../core/services/user.service';
import { ActivityEntry } from '../../../core/models/activity';
import { Page } from '../../../core/models/page';

/** A line at this local date and time. */
function line(id: number, at: Date, changes: Partial<ActivityEntry> = {}): ActivityEntry {
  return {
    id,
    occurredAt: at.toISOString(),
    userId: '1',
    userDisplayName: 'Isaac',
    action: 'login',
    attemptedEmail: null,
    reason: null,
    targetType: null,
    targetId: null,
    targetName: null,
    ...changes,
  };
}

const TODAY = new Date();
const TODAY_AT_9 = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate(), 9, 5);
const EARLIER = new Date(2026, 0, 15, 18, 30);

describe('DashboardActivityPage', () => {
  let fixture: ComponentFixture<DashboardActivityPage>;
  let host: HTMLElement;
  let value: ReturnType<typeof signal<Page<ActivityEntry>>>;
  let setFilters: ReturnType<typeof vi.fn>;
  let setPage: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    value = signal<Page<ActivityEntry>>({
      content: [
        line(3, TODAY_AT_9),
        line(2, EARLIER, {
          userId: null,
          userDisplayName: null,
          action: 'login_rejected',
          attemptedEmail: 'someone@example.com',
          reason: 'not_registered',
        }),
      ],
      page: 0,
      size: 50,
      totalElements: 120,
      totalPages: 3,
    });
    setFilters = vi.fn();
    setPage = vi.fn();
    // Just the parts of httpResource the page reads, already loaded
    const entries = {
      status: () => 'resolved',
      hasValue: () => true,
      value,
      isLoading: () => false,
      error: () => undefined,
      reload: () => true,
    };
    const users = {
      status: () => 'resolved',
      hasValue: () => true,
      value: signal([{ id: '2', displayName: 'Carlos Teran' }]),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: ActivityService, useValue: { entries, setFilters, setPage } },
        { provide: UserService, useValue: { users } },
      ],
    });
    fixture = TestBed.createComponent(DashboardActivityPage);
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  function button(text: string): HTMLButtonElement {
    return [...host.querySelectorAll('button')].find((b) => b.textContent!.trim() === text)!;
  }

  /** Types a value into an input or select, the way the browser reports a change. */
  async function change(id: string, newValue: string): Promise<void> {
    const field = host.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)!;
    field.value = newValue;
    field.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  it('starts every visit without filters', () => {
    expect(setFilters).toHaveBeenCalledWith({});
  });

  it('groups the lines by day, each under its heading', () => {
    const headings = [...host.querySelectorAll('h2')].map((h) => h.textContent!.trim());
    expect(headings).toEqual(['Today', 'Thursday 15 January 2026']);

    const today = host.querySelector('section')!;
    expect(today.textContent!.replace(/\s+/g, ' ')).toContain('Isaac signed in');
    expect(today.querySelector('time')!.textContent!.trim()).toBe('09:05');
  });

  it('explains why a sign-in was refused', () => {
    const text = host.textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('Refused sign-in for someone@example.com');
    expect(text).toContain("This email isn't a dashboard user.");
  });

  it('filters by kind and person together', async () => {
    button('Refused sign-ins').click();
    await fixture.whenStable();
    await change('activity-user', '2');

    expect(setFilters).toHaveBeenLastCalledWith({
      action: 'login_rejected',
      userId: '2',
      from: undefined,
      to: undefined,
    });
  });

  it('sends whole days, in the local time zone, with "To" included', async () => {
    await change('activity-from', '2026-12-01');
    await change('activity-to', '2026-12-07');

    expect(setFilters).toHaveBeenLastCalledWith(
      expect.objectContaining({
        from: new Date(2026, 11, 1).toISOString(),
        to: new Date(2026, 11, 8).toISOString(),
      }),
    );
  });

  it('keeps the list as it was while the days are in the wrong order', async () => {
    await change('activity-from', '10/12/2026');
    setFilters.mockClear();
    await change('activity-to', '01/12/2026');
    host.querySelector('#activity-to')!.dispatchEvent(new Event('blur'));
    await fixture.whenStable();

    expect(setFilters).not.toHaveBeenCalled();
    expect(host.querySelector('#activity-to-error')!.textContent).toContain('or a later one');
  });

  it('filters again once an unreadable day is corrected', async () => {
    await change('activity-to', 'soon');
    setFilters.mockClear();
    await change('activity-to', '07/12/2026');

    expect(setFilters).toHaveBeenLastCalledWith(
      expect.objectContaining({ to: new Date(2026, 11, 8).toISOString() }),
    );
  });

  it('empties an unreadable day with the rest of the filters', async () => {
    await change('activity-from', '2026-12-01');
    await change('activity-to', 'soon');
    button('Clear filters').click();
    await fixture.whenStable();

    expect(host.querySelector<HTMLInputElement>('#activity-to')!.value).toBe('');
  });

  it('clears every filter at once', async () => {
    await change('activity-from', '2026-12-01');
    button('Clear filters').click();
    await fixture.whenStable();

    expect(setFilters).toHaveBeenLastCalledWith({
      userId: undefined,
      from: undefined,
      to: undefined,
    });
    expect(button('Clear filters')).toBeUndefined();
  });

  it('moves between pages, and Newer waits on the first one', async () => {
    expect(host.querySelector('nav')!.textContent).toContain('Page 1 of 3');
    expect(button('Newer').disabled).toBe(true);

    button('Older').click();
    expect(setPage).toHaveBeenCalledWith(1);
  });
});
